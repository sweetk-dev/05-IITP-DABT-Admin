import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';

const PATHS = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  down: <path d="M6 9l6 6 6-6" />,
  right: <path d="M9 6l6 6-6 6" />,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
};

export function Icon({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}

export type Tone = 'blue' | 'green' | 'red' | 'yellow' | 'gray';

export function Tag({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`dc-tag ${tone}`}>{children}</span>;
}

export function CopyButton({ text, label, idle = '복사', className = 'dc-copy' }: { text: string; label?: string; idle?: string; className?: string }) {
  const [message, setMessage] = useState('');
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    let done = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      done = false;
    }
    setMessage(done ? '복사됨' : '복사 안 됨');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(''), 1600);
  };

  return (
    <button type="button" className={className} onClick={copy}>
      <Icon name="copy" size={17} />
      {label && <span className="dc-hide">{label} </span>}
      <span aria-live="polite">{message || idle}</span>
    </button>
  );
}

/** JSON을 들여쓰기해 색으로 구분한다. */
export function Json({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2);
  const pattern = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|true|false|null)/gi;
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    nodes.push(text.slice(last, match.index));
    const [whole, str, colon] = match;
    nodes.push(<span key={match.index} className={str ? (colon ? 'k' : 's') : 'n'}>{str ?? whole}</span>);
    if (colon) nodes.push(colon);
    last = match.index + whole.length;
  }
  nodes.push(text.slice(last));
  return <>{nodes}</>;
}

/** 요청 예제에서 따옴표로 묶인 값만 색을 준다. */
function Quoted({ text }: { text: string }) {
  return <>{text.split(/("[^"\n]*"|'[^'\n]*'|`[^`]*`)/).map((part, i) => (i % 2 ? <span key={i} className="s">{part}</span> : part))}</>;
}

export function RequestExample({ curl, js }: { curl: string; js: string }) {
  const [lang, setLang] = useState<'curl' | 'js'>('curl');
  const text = lang === 'curl' ? curl : js;
  return (
    <div className="dc-code">
      <div className="dc-code-bar">
        <div className="dc-code-tabs" role="group" aria-label="예제 언어">
          <button type="button" aria-pressed={lang === 'curl'} onClick={() => setLang('curl')}>cURL</button>
          <button type="button" aria-pressed={lang === 'js'} onClick={() => setLang('js')}>JavaScript</button>
        </div>
        <CopyButton text={text} label="요청 예제" />
      </div>
      <pre tabIndex={0} role="region" aria-label="요청 예제"><Quoted text={text} /></pre>
    </div>
  );
}

export function ResponseExample({ value, title = '성공 응답', copy = true }: { value: unknown; title?: string; copy?: boolean }) {
  return (
    <div className="dc-code ok">
      <div className="dc-code-bar">
        <div className="dc-code-title"><Tag tone="green">200</Tag>{title}</div>
        {copy && <CopyButton text={JSON.stringify(value, null, 2)} label="응답 예제" />}
      </div>
      <pre tabIndex={0} role="region" aria-label="응답 예제"><Json value={value} /></pre>
    </div>
  );
}

export function PathText({ path }: { path: string }) {
  return <>{path.split('/').map((part, i) => (i ? <span key={i}>/<wbr />{part}</span> : part))}</>;
}

export function Segment<T extends string>({ label, items, value, onChange }: { label: string; items: Array<{ value: T; label: string }>; value: T; onChange: (value: T) => void }) {
  return (
    <div className="dc-seg" role="group" aria-label={label}>
      {items.map((item) => (
        <button key={item.value} type="button" aria-pressed={item.value === value} onClick={() => onChange(item.value)}>{item.label}</button>
      ))}
    </div>
  );
}

interface FieldBase {
  label: string;
  optional?: boolean;
  count?: string;
  help?: string;
  error?: string;
  ok?: string;
  side?: ReactNode;
}
type FieldProps = FieldBase &
  (
    | ({ multiline?: false } & InputHTMLAttributes<HTMLInputElement>)
    | ({ multiline: true } & TextareaHTMLAttributes<HTMLTextAreaElement>)
  );

export function Field({ label, optional, count, help, error, ok, side, multiline, ...control }: FieldProps) {
  const id = useId();
  const message = error || ok || help;
  const common = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': message ? `${id}-help` : undefined };
  const box = multiline ? (
    <textarea {...common} {...(control as TextareaHTMLAttributes<HTMLTextAreaElement>)} />
  ) : (
    <input {...common} {...(control as InputHTMLAttributes<HTMLInputElement>)} />
  );
  return (
    <div className="dc-field">
      <div className="top">
        <label htmlFor={id}>{label}{optional && <span> (선택)</span>}</label>
        {count && <span className="dc-small">{count}</span>}
      </div>
      {side ? <div className="side">{box}{side}</div> : box}
      {message && <p id={`${id}-help`} className={`help ${error ? 'dc-err' : ok ? 'dc-okmsg' : ''}`}>{message}</p>}
    </div>
  );
}

/** 처음 불러올 때, 실패했을 때, 비었을 때의 안내 */
export function LoadState({ loading, error, empty, onRetry }: { loading: boolean; error?: string; empty?: string; onRetry?: () => void }) {
  if (error) {
    return (
      <div className="dc-state" role="alert">
        <p>{error}</p>
        {onRetry && <button type="button" className="dc-btn sm" onClick={onRetry}>다시 불러오기</button>}
      </div>
    );
  }
  return <p className="dc-state" role="status">{loading ? '불러오는 중입니다.' : empty}</p>;
}

export function Pager({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  if (total <= 1) return null;
  return (
    <nav className="dc-pages" aria-label="쪽 이동">
      <button type="button" className="dc-btn sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>이전</button>
      <span aria-live="polite">{page} / {total}쪽</span>
      <button type="button" className="dc-btn sm" disabled={page >= total} onClick={() => onChange(page + 1)}>다음</button>
    </nav>
  );
}

export function ErrorTable({ rows }: { rows: Array<{ code: string; cause: string; fix: string }> }) {
  return (
    <table className="dc-table stack">
      <thead><tr><th scope="col" style={{ width: '12%' }}>코드</th><th scope="col" style={{ width: '40%' }}>원인</th><th scope="col">해결 방법</th></tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.code}><th scope="row"><Tag tone="red">{row.code}</Tag></th><td className="wide">{row.cause}</td><td className="wide">{row.fix}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export const dotDate = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return '';
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}.${two(date.getMonth() + 1)}.${two(date.getDate())}`;
};
