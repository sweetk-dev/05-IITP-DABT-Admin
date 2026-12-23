import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CopyButton, ErrorTable, Icon, LoadState, PathText, RequestExample, ResponseExample, Tag } from '../../components/user/ui';
import { API_ERRORS } from '../../constants/apiCatalog';
import { OPEN_API_DOC_URL, OPEN_API_SERVER_URL } from '../../config';
import { useOpenApiSpec } from '../../hooks/useOpenApiSpec';
import { ROUTES } from '../../routes';
import { SITE_TITLE } from '../../utils/documentTitle';
import { searchSpec, toCurl, toFetch, type ApiOperation, type ApiSection, type ApiSpec } from '../../utils/openApiSpec';

const DOCS = ROUTES.PUBLIC.DOCS;
const sectionUrl = (section: ApiSection) => `${DOCS}/${section.slug}`;
const operationUrl = (section: ApiSection, op: ApiOperation) => `${DOCS}/${section.slug}/${op.id}`;

const BASICS = [
  ['auth', '인증 방법'],
  ['format', '공통 응답 형식'],
  ['errors', '오류 코드'],
];

const COMMON_RESPONSE = { success: true, status: '200', data: { page: 0, size: 20, total: 1, content: [] } };

function groupNames(spec: ApiSpec) {
  return Array.from(new Set(spec.sections.map((section) => section.group)));
}

function OperationList({ items }: { items: Array<{ section: ApiSection; operation: ApiOperation }> }) {
  return (
    <div className="dc-ops">
      {items.map(({ section, operation }) => (
        <Link key={operation.id} to={operationUrl(section, operation)}>
          <b>{operation.title}</b>
          <code>{operation.method} <PathText path={operation.path} /></code>
        </Link>
      ))}
    </div>
  );
}

function SideNav({ spec, current, operation }: { spec: ApiSpec; current?: ApiSection; operation?: ApiOperation }) {
  return (
    <nav className="dc-side" aria-label="API 문서 목록">
      <strong>기본 안내</strong>
      <ul>{BASICS.map(([id, title]) => <li key={id}><Link to={`${DOCS}#${id}`}>{title}</Link></li>)}</ul>
      {groupNames(spec).map((group) => (
        <div key={group}>
          <strong style={{ marginTop: 24 }}>{group}</strong>
          <ul>
            {spec.sections.filter((section) => section.group === group).map((section) => {
              const open = section === current;
              return (
                <li key={section.slug}>
                  <Link to={sectionUrl(section)} className={open ? 'open' : undefined} aria-current={open && !operation ? 'page' : undefined}>
                    {section.name}<Icon name="right" size={15} />
                  </Link>
                  {open && (
                    <ul>
                      {section.operations.map((op) => (
                        <li key={op.id}><Link to={operationUrl(section, op)} aria-current={op === operation ? 'page' : undefined}>{op.title}</Link></li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Search({ spec }: { spec: ApiSpec }) {
  const [params, setParams] = useSearchParams();
  const keyword = params.get('q') ?? '';
  const [value, setValue] = useState(keyword);
  useEffect(() => setValue(keyword), [keyword]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setParams(value.trim() ? { q: value.trim() } : {});
  };
  const found = searchSpec(spec, keyword);
  return (
    <>
      <form role="search" aria-label="API 문서" className="dc-find big" style={{ marginTop: 28 }} onSubmit={submit}>
        <Icon name="search" />
        <input type="search" aria-label="API 문서 검색" placeholder="이름이나 주소로 검색하세요. 예: 엘리베이터" value={value} onChange={(e) => setValue(e.target.value)} />
      </form>
      {keyword && (
        <section>
          <h2><span role="status">‘{keyword}’ 검색 결과 {found.length}개</span></h2>
          {found.length > 0 ? <OperationList items={found} /> : <p className="dc-sub">다른 낱말로 찾거나 아래 목록에서 골라 주세요.</p>}
        </section>
      )}
    </>
  );
}

function Overview({ spec }: { spec: ApiSpec }) {
  const count = spec.sections.reduce((sum, section) => sum + section.operations.length, 0);
  return (
    <div className="dc-doc">
      <div>
        <h1 style={{ marginTop: 0 }}>API 문서</h1>
        <p className="dc-lead">주제 {spec.sections.length}개에서 API {count}개를 제공합니다.{spec.version && ` 문서 판은 ${spec.version}입니다.`}</p>
        <Search spec={spec} />
        {groupNames(spec).map((group) => (
          <section key={group}>
            <h2>{group}</h2>
            <div className="dc-list2">
              {spec.sections.filter((section) => section.group === group).map((section) => (
                <Link key={section.slug} to={sectionUrl(section)}>{section.name}<span>{section.desc}</span></Link>
              ))}
            </div>
          </section>
        ))}
        <h2 id="auth">인증 방법</h2>
        <p>발급받은 인증키를 요청마다 <code className="k">X-API-KEY</code> 헤더에 넣습니다. 인증키는 <Link className="dc-link" to={ROUTES.USER.OPEN_API_MANAGEMENT}>인증키 화면</Link>에서 신청합니다.</p>
        <div className="dc-path">
          <span className="dc-small">서버 주소</span>
          <code>{OPEN_API_SERVER_URL}</code>
          <CopyButton className="dc-btn sm" text={OPEN_API_SERVER_URL} idle="주소 복사" />
        </div>
        <h2 id="format">공통 응답 형식</h2>
        <p style={{ marginBottom: 16 }}>모든 응답은 JSON이고 실제 자료는 <code className="k">data</code> 안에 있습니다. 페이지별로 받는 API는 <code className="k">content</code>에 목록이, <code className="k">total</code>에 전체 개수가 들어 있습니다.</p>
        <ResponseExample value={COMMON_RESPONSE} />
        <h2 id="errors">오류 코드</h2>
        <ErrorTable rows={API_ERRORS} />
      </div>
      <Toc items={BASICS} />
    </div>
  );
}

function Toc({ items }: { items: string[][] }) {
  return (
    <nav className="dc-toc" aria-label="이 문서의 목차">
      <strong>이 문서의 목차</strong>
      {items.map(([id, title]) => <Link key={id} to={`#${id}`}>{title}</Link>)}
    </nav>
  );
}

function Crumb({ section, title }: { section: ApiSection; title?: string }) {
  return (
    <nav className="dc-crumb" aria-label="현재 위치">
      <Link to={DOCS}>API 문서</Link><Icon name="right" size={14} />
      <span>{section.group}</span>
      {title && <><Icon name="right" size={14} /><Link to={sectionUrl(section)}>{section.name}</Link></>}
    </nav>
  );
}

function SectionPage({ section }: { section: ApiSection }) {
  return (
    <div className="dc-doc one">
      <div>
        <Crumb section={section} />
        <h1>{section.name}</h1>
        <p className="dc-lead">{section.desc}</p>
        <h2>API {section.operations.length}개</h2>
        <OperationList items={section.operations.map((operation) => ({ section, operation }))} />
      </div>
    </div>
  );
}

function OperationPage({ section, op }: { section: ApiSection; op: ApiOperation }) {
  const next = section.operations[section.operations.indexOf(op) + 1];
  const toc = [
    ...(op.params.length ? [['params', '요청 변수']] : []),
    ['request', '요청 예제'],
    ...(op.example !== undefined ? [['response', '응답 예제']] : []),
    ...(op.fields.length ? [['fields', '응답 항목']] : []),
    ['errors', '오류'],
  ];
  return (
    <div className="dc-doc">
      <div>
        <Crumb section={section} title={op.title} />
        <h1>{op.title}</h1>
        {op.desc && <p className="dc-lead" style={{ whiteSpace: 'pre-line' }}>{op.desc}</p>}
        <details className="dc-mtoc">
          <summary>이 문서의 목차<Icon name="down" size={18} /></summary>
          <nav aria-label="목차와 같은 주제의 문서">
            {toc.map(([id, title]) => <Link key={id} to={`#${id}`}>{title}</Link>)}
            {section.operations.length > 1 && <strong>{section.name}의 다른 문서</strong>}
            {section.operations.filter((item) => item !== op).map((item) => <Link key={item.id} to={operationUrl(section, item)}>{item.title}</Link>)}
          </nav>
        </details>
        <div className="dc-path">
          <code><Tag tone="blue">{op.method}</Tag><PathText path={op.path} /></code>
          <CopyButton className="dc-btn sm" text={`${OPEN_API_SERVER_URL}${op.path}`} idle="주소 복사" />
        </div>
        {op.params.length > 0 && (
          <>
            <h2 id="params">요청 변수</h2>
            <table className="dc-table stack">
              <thead><tr><th scope="col" style={{ width: '22%' }}>이름</th><th scope="col" style={{ width: '12%' }}>구분</th><th scope="col">설명</th><th scope="col" style={{ width: '18%' }}>예시</th></tr></thead>
              <tbody>
                {op.params.map((param) => (
                  <tr key={param.name}>
                    <th scope="row" className="m">{param.name}</th>
                    <td>{param.required ? <Tag tone="blue">필수</Tag> : <span className="dc-small">선택</span>}</td>
                    <td className="wide">{param.desc}</td>
                    <td className="m ex">{param.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <h2 id="request">요청 예제</h2>
        <RequestExample curl={toCurl(op)} js={toFetch(op)} />
        {op.example !== undefined && (
          <>
            <h2 id="response">응답 예제</h2>
            <ResponseExample value={op.example} />
          </>
        )}
        {op.fields.length > 0 && (
          <>
            <h2 id="fields">응답 항목</h2>
            <table className="dc-table stack">
              <thead><tr><th scope="col" style={{ width: '38%' }}>이름</th><th scope="col">설명</th></tr></thead>
              <tbody>{op.fields.map((field) => <tr key={field.name}><th scope="row" className="m">{field.name}</th><td className="wide">{field.desc}</td></tr>)}</tbody>
            </table>
          </>
        )}
        <h2 id="errors">오류</h2>
        <ErrorTable rows={API_ERRORS} />
        {next && (
          <Link className="dc-next" to={operationUrl(section, next)}><span><small>다음 문서</small>{next.title}</span><Icon name="right" size={22} /></Link>
        )}
      </div>
      <Toc items={toc} />
    </div>
  );
}

export default function ApiDocs() {
  const { category, operation } = useParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const { status, spec, retry } = useOpenApiSpec();
  const section = spec?.sections.find((item) => item.slug === category);
  const op = section?.operations.find((item) => item.id === operation);

  useEffect(() => {
    if (!spec) return;
    if ((category && !section) || (operation && !op)) navigate(section ? sectionUrl(section) : DOCS, { replace: true });
  }, [spec, category, operation, section, op, navigate]);

  useEffect(() => {
    if (section) document.title = `${op?.title ?? section.name} | ${SITE_TITLE}`;
  }, [section, op]);

  // 명세를 불러온 뒤에야 제목이 생기므로 주소의 위치로 한 번 더 옮긴다.
  useEffect(() => {
    if (spec && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [spec, hash]);

  if (!spec) {
    return (
      <div className="dc-wrap">
        <h1>API 문서</h1>
        {status === 'loading' ? (
          <LoadState loading />
        ) : (
          <div className="dc-state" role="alert">
            <p>API 문서를 불러오지 못했습니다. 다시 불러오거나 원본 문서를 확인해 주세요.</p>
            <div className="dc-row" style={{ justifyContent: 'center' }}>
              <button type="button" className="dc-btn sm" onClick={retry}>다시 불러오기</button>
              <a className="dc-btn sm" href={OPEN_API_DOC_URL} target="_blank" rel="noopener noreferrer">원본 문서 열기<span className="dc-hide"> (새 창)</span></a>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="dc-docs">
      <SideNav spec={spec} current={section} operation={op} />
      {section && op ? <OperationPage key={op.id} section={section} op={op} /> : section ? <SectionPage section={section} /> : <Overview spec={spec} />}
    </div>
  );
}
