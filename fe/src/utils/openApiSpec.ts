import { API_GROUPS, ETC_CATEGORY, type ApiCategory } from '../constants/apiCatalog';
import { OPEN_API_SERVER_URL } from '../config';

/* OpenAPI 3.0 명세 중 화면에 쓰는 부분만 정의한다. */
interface SpecSchema {
  $ref?: string;
  type?: string;
  format?: string;
  description?: string;
  example?: unknown;
  default?: unknown;
  enum?: unknown[];
  items?: SpecSchema;
  properties?: Record<string, SpecSchema>;
  allOf?: SpecSchema[];
}
interface SpecParameter {
  name: string;
  in: string;
  description?: string;
  required?: boolean;
  example?: unknown;
  schema?: SpecSchema;
}
interface SpecOperation {
  summary?: string;
  description?: string;
  parameters?: SpecParameter[];
  responses?: Record<string, { content?: Record<string, { schema?: SpecSchema }> }>;
}
interface SpecDocument {
  info?: { version?: string };
  paths: Record<string, Record<string, SpecOperation>>;
  components?: { schemas?: Record<string, SpecSchema> };
}

export interface ApiParam {
  name: string;
  required: boolean;
  desc: string;
  example: string;
  inPath: boolean;
}
export interface ApiField {
  name: string;
  desc: string;
}
export interface ApiOperation {
  id: string;
  method: string;
  path: string;
  title: string;
  desc: string;
  params: ApiParam[];
  example: unknown;
  fields: ApiField[];
}
export interface ApiSection extends ApiCategory {
  group: string;
  operations: ApiOperation[];
}
export interface ApiSpec {
  version: string;
  sections: ApiSection[];
}

const VERSION_PREFIX = /^\/api\/v\d+/;
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function findCategory(path: string): { slug: string; group: string } {
  const rest = path.replace(VERSION_PREFIX, '');
  let best = { slug: ETC_CATEGORY.slug, group: ETC_CATEGORY.name, length: 0 };
  for (const group of API_GROUPS) {
    for (const item of group.items) {
      for (const prefix of item.prefixes) {
        if ((rest === prefix || rest.startsWith(`${prefix}/`)) && prefix.length > best.length) {
          best = { slug: item.slug, group: group.name, length: prefix.length };
        }
      }
    }
  }
  return best;
}

/** 명세의 요약을 화면 제목으로 다듬는다. */
export function toTitle(summary: string): string {
  return summary
    .replace(/\s+/g, ' ')
    .replace(/[!\s]+$/, '')
    .replace(/\s*\((전체 결과|all)\)$/i, ', 전체 결과')
    .replace(/\s*\((페이징|paging)\)$/i, ', 페이지별')
    .replace(/^해당 ?연도의?\s*(.*?)\s*조회\s*\(연도\)$/, '$1, 연도별')
    .replace(/\s*조회\s*\(최신\)$/, ', 최신')
    .replace(/\s*조회\s*\(연도\)$/, ', 최신')
    .replace(/\s*통계 정보 조회$/, ', 통계 정보')
    .replace(/^이동형 POI /, '관광지 ')
    .trim();
}

const unique = (values: unknown[]) => Array.from(new Set(values.map(String)));

class SchemaReader {
  private readonly schemas: Record<string, SpecSchema>;

  constructor(doc: SpecDocument) {
    this.schemas = doc.components?.schemas ?? {};
  }

  resolve(schema?: SpecSchema): SpecSchema {
    if (!schema) return {};
    if (schema.$ref) return this.resolve(this.schemas[schema.$ref.split('/').pop() ?? '']);
    if (schema.allOf) {
      const parts = schema.allOf.map((part) => this.resolve(part));
      return { ...schema, allOf: undefined, properties: Object.assign({}, ...parts.map((part) => part.properties ?? {})) };
    }
    return schema;
  }

  example(schema?: SpecSchema, depth = 0): unknown {
    const s = this.resolve(schema);
    if (depth > 6) return null;
    if (s.properties) {
      return Object.fromEntries(Object.entries(s.properties).map(([key, value]) => [key, this.example(value, depth + 1)]));
    }
    if (s.type === 'array') return [this.example(s.items, depth + 1)];
    const given = s.example ?? s.default ?? s.enum?.[0];
    if (s.type === 'integer' || s.type === 'number') {
      const parsed = Number(given ?? 0);
      return Number.isNaN(parsed) ? 0 : parsed;
    }
    if (s.type === 'boolean') return given === undefined ? true : given === true || given === 'true';
    if (given !== undefined) return given;
    if (s.format === 'date') return '2026-01-01';
    if (s.format === 'date-time') return '2026-01-01T00:00:00';
    return s.type === 'object' ? {} : '문자열';
  }

  /** 감싸는 틀(success, data, content)을 걷어 낸 실제 자료의 항목 목록 */
  fields(schema?: SpecSchema): ApiField[] {
    let s = this.resolve(schema);
    for (let i = 0; i < 4; i += 1) {
      const inner: SpecSchema | undefined = s.type === 'array' ? s.items : s.properties?.data ?? s.properties?.content;
      if (!inner) break;
      s = this.resolve(inner);
    }
    return Object.entries(s.properties ?? {}).flatMap(([name, value]) => {
      const v = this.resolve(value);
      const desc = value.description || v.description || '';
      const child = v.type === 'array' ? this.resolve(v.items) : v;
      const nested = Object.entries(child.properties ?? {}).map(([key, sub]) => ({
        name: `${name}.${key}`,
        desc: sub.description || this.resolve(sub).description || '',
      }));
      return [{ name, desc }, ...nested];
    });
  }
}

function toParam(param: SpecParameter, reader: SchemaReader): ApiParam {
  const schema = reader.resolve(param.schema);
  let desc = (param.description || schema.description || '').replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').trim();
  const values = unique(schema.enum ?? []);
  if (values.length > 0 && !desc.includes(values[0])) desc = `${desc}${desc ? '. ' : ''}가능한 값: ${values.join(', ')}`;
  const fallback: Record<string, string> = { page: '0', size: '20' };
  const example = param.example ?? schema.example ?? fallback[param.name] ?? schema.default ?? values[0] ?? '';
  return { name: param.name, required: !!param.required, desc, example: String(example), inPath: param.in === 'path' };
}

export function parseSpec(doc: SpecDocument): ApiSpec {
  const reader = new SchemaReader(doc);
  const bySlug = new Map<string, ApiOperation[]>();
  for (const [path, methods] of Object.entries(doc.paths)) {
    for (const method of METHODS) {
      const operation = methods[method];
      if (!operation) continue;
      const response = operation.responses?.['200']?.content;
      const schema = response ? Object.values(response)[0]?.schema : undefined;
      const { slug } = findCategory(path);
      const id = path.replace(VERSION_PREFIX, '').replace(/[{}]/g, '').split('/').filter(Boolean).join('.');
      const list = bySlug.get(slug) ?? [];
      list.push({
        id: method === 'get' ? id : `${id}.${method}`,
        method: method.toUpperCase(),
        path,
        title: toTitle(operation.summary || path),
        desc: (operation.description ?? '').trim(),
        params: (operation.parameters ?? [])
          .filter((param) => param.in === 'path' || param.in === 'query')
          .map((param) => toParam(param, reader))
          .sort((a, b) => Number(b.required) - Number(a.required)),
        example: schema ? reader.example(schema) : undefined,
        fields: reader.fields(schema),
      });
      bySlug.set(slug, list);
    }
  }
  const sections: ApiSection[] = [];
  for (const group of API_GROUPS) {
    for (const item of group.items) {
      const operations = bySlug.get(item.slug);
      if (operations) sections.push({ ...item, group: group.name, operations });
    }
  }
  const rest = bySlug.get(ETC_CATEGORY.slug);
  if (rest) sections.push({ ...ETC_CATEGORY, group: ETC_CATEGORY.name, operations: rest });
  return { version: doc.info?.version ?? '', sections };
}

let cached: Promise<ApiSpec> | undefined;

/** 운영 중인 API 서버의 명세를 불러온다. 실패하면 다음 호출에서 다시 시도한다. */
export function loadSpec(): Promise<ApiSpec> {
  cached ??= fetch(`${OPEN_API_SERVER_URL}/v3/api-docs`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<SpecDocument>;
    })
    .then(parseSpec)
    .catch((error) => {
      cached = undefined;
      throw error;
    });
  return cached;
}

/** 띄어쓰기를 무시하고 이름, 설명, 주소에서 찾는다. */
export function searchSpec(spec: ApiSpec, keyword: string): Array<{ section: ApiSection; operation: ApiOperation }> {
  const squeeze = (value: string) => value.toLowerCase().replace(/\s+/g, '');
  const word = squeeze(keyword);
  if (!word) return [];
  return spec.sections.flatMap((section) =>
    section.operations
      .filter((op) => squeeze(`${section.name}|${op.title}|${op.desc}|${op.path}`).includes(word))
      .map((operation) => ({ section, operation }))
  );
}

function requestParts(op: ApiOperation) {
  const required = op.params.filter((param) => param.required);
  const path = required.filter((param) => param.inPath).reduce((url, param) => url.replace(`{${param.name}}`, encodeURIComponent(param.example || '1')), op.path);
  return { url: `${OPEN_API_SERVER_URL}${path}`, query: required.filter((param) => !param.inPath) };
}

export function toCurl(op: ApiOperation): string {
  const { url, query } = requestParts(op);
  const lines = [query.length ? 'curl -G' : 'curl', `"${url}"`, '-H "X-API-KEY: {발급받은 인증키}"', ...query.map((param) => `--data-urlencode "${param.name}=${param.example}"`)];
  return `${lines[0]} \\\n  ${lines.slice(1).join(' \\\n  ')}`;
}

export function toFetch(op: ApiOperation): string {
  const { url, query } = requestParts(op);
  const head = query.length ? `const params = new URLSearchParams({\n${query.map((param) => `  ${param.name}: '${param.example}',`).join('\n')}\n});\n\n` : '';
  const address = query.length ? `\`${url}?\${params}\`` : `'${url}'`;
  return `${head}const res = await fetch(\n  ${address},\n  { headers: { 'X-API-KEY': '{발급받은 인증키}' } }\n);\nconst { data } = await res.json();`;
}
