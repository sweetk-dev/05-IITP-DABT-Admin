import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isValidApiKeyDesc, isValidApiKeyName, type UserOpenApiKeyItem } from '@iitp-dabt/common';
import { createUserOpenApi, deleteUserOpenApi, extendUserOpenApi, getUserOpenApiList } from '../../api';
import { CopyButton, Field, LoadState, RequestExample, Segment, Tag, type Tone } from '../../components/user/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getOpenApiKeyStatus } from '../../utils/openApiStatus';
import { handleApiResponse } from '../../utils/apiResponseHandler';
import { OPEN_API_SERVER_URL } from '../../config';
import { ROUTES } from '../../routes';

type Period = '90' | '365' | 'custom';
type Panel = { keyId: number; kind: 'extend' | 'delete' } | null;

const NAME_MAX = 40;
const DESC_MAX = 200;
const ALLOWED = '한글, 영문, 숫자, 띄어쓰기와 - _ . 만 쓸 수 있습니다.';

const two = (n: number) => String(n).padStart(2, '0');
const toYmd = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
const addDays = (ymd: string, days: number) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return toYmd(new Date(y, m - 1, d + days));
};
const today = () => toYmd(new Date());
const korean = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
};
const daysLeft = (ymd: string) => {
  const day = (value: string) => {
    const [y, m, d] = value.split('-').map(Number);
    return Date.UTC(y, m - 1, d) / 86400000;
  };
  return day(ymd) - day(today());
};

function getState(key: UserOpenApiKeyItem): { label: string; tone: Tone; kind: 'pending' | 'active' | 'expired' } {
  const kind = getOpenApiKeyStatus(key);
  if (kind === 'active') return { label: '사용 중', tone: 'green', kind };
  if (kind === 'expired') return { label: '만료', tone: 'gray', kind };
  return key.keyRejectReason ? { label: '반려', tone: 'red', kind } : { label: '승인 대기', tone: 'yellow', kind };
}

const maskKey = (value: string) => (value.length > 8 ? `${value.slice(0, 4)}••••••••${value.slice(-4)}` : '••••••••');

function KeyRow({ item, panel, setPanel, onChanged }: { item: UserOpenApiKeyItem; panel: Panel; setPanel: (panel: Panel) => void; onChanged: (message: string) => void }) {
  const [days, setDays] = useState<'90' | '365'>('90');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const state = getState(item);
  const start = item.startDt?.slice(0, 10) ?? '';
  const end = item.endDt?.slice(0, 10) ?? '';
  const left = end ? daysLeft(end) : null;
  const open = panel?.keyId === item.keyId ? panel.kind : '';
  const removeLabel = state.label === '승인 대기' ? '신청 취소' : '삭제';
  // 남은 기간이 있으면 종료일부터, 이미 지났으면 오늘부터 늘린다.
  const newEnd = addDays(end && end > today() ? end : today(), Number(days));

  const toggle = (kind: 'extend' | 'delete') => {
    setError('');
    setPanel(open === kind ? null : { keyId: item.keyId, kind });
  };
  const run = async (request: () => ReturnType<typeof deleteUserOpenApi> | ReturnType<typeof extendUserOpenApi>, message: string) => {
    setBusy(true);
    setError('');
    const response = await request();
    setBusy(false);
    if (response.success) {
      setPanel(null);
      onChanged(message);
    } else {
      handleApiResponse<unknown>(response, undefined, setError);
    }
  };

  return (
    <li>
      <div className="dc-key">
        <div className="st"><Tag tone={state.tone}>{state.label}</Tag></div>
        <div>
          <h3>{item.keyName}</h3>
          {state.kind === 'pending' ? (
            <p className="dc-small">{item.keyRejectReason ? `사유: ${item.keyRejectReason}` : '승인되면 키가 표시됩니다.'}</p>
          ) : (
            <><code>{maskKey(item.authKey)}</code> <CopyButton text={item.authKey} label={`${item.keyName} 인증키`} /></>
          )}
        </div>
        <div className="when">
          {start || end ? <div>{start.replace(/-/g, '.')} ~ {end.replace(/-/g, '.')}</div> : <div>기간 제한 없음</div>}
          {state.kind === 'active' && left !== null && <span className={left <= 7 ? 'soon' : undefined}>{left > 0 ? `${left}일 남음` : '오늘까지'}</span>}
        </div>
        <div className="acts">
          {state.kind !== 'pending' && <button type="button" className="dc-btn sm" aria-expanded={open === 'extend'} onClick={() => toggle('extend')}>기간 연장<span className="dc-hide"> {item.keyName}</span></button>}
          <button type="button" className="dc-btn sm" aria-expanded={open === 'delete'} onClick={() => toggle('delete')}>{removeLabel}<span className="dc-hide"> {item.keyName}</span></button>
        </div>
      </div>
      {open === 'extend' && (
        <div className="dc-panel">
          <div>
            <strong>{item.keyName} 기간 연장</strong>
            <div style={{ marginTop: 12 }}><Segment label="연장 기간" items={[{ value: '90', label: '90일' }, { value: '365', label: '1년' }]} value={days} onChange={setDays} /></div>
            <p aria-live="polite">연장하면 {korean(newEnd)}까지 쓸 수 있습니다.</p>
            {error && <p className="dc-err" role="alert">{error}</p>}
          </div>
          <div className="dc-row">
            <button type="button" className="dc-btn sm" onClick={() => setPanel(null)}>취소</button>
            <button type="button" className="dc-btn sm pri" disabled={busy} onClick={() => run(() => extendUserOpenApi({ keyId: String(item.keyId) }, { startDt: start || today(), endDt: newEnd }), `${item.keyName} 키의 기간을 ${korean(newEnd)}까지 늘렸습니다.`)}>연장하기</button>
          </div>
        </div>
      )}
      {open === 'delete' && (
        <div className="dc-panel red">
          <div>
            <strong>{state.kind === 'pending' ? `${item.keyName} 신청을 지울까요?` : `${item.keyName} 키를 삭제할까요?`}</strong>
            <p>{state.kind === 'pending' ? '지운 신청은 되돌릴 수 없습니다.' : '이 키로 보내는 요청이 모두 거절됩니다. 삭제한 키는 되돌릴 수 없습니다.'}</p>
            {error && <p className="dc-err" role="alert">{error}</p>}
          </div>
          <div className="dc-row">
            <button type="button" className="dc-btn sm" onClick={() => setPanel(null)}>닫기</button>
            <button type="button" className="dc-btn sm del" disabled={busy} onClick={() => run(() => deleteUserOpenApi(item.keyId), state.kind === 'pending' ? '신청을 지웠습니다.' : `${item.keyName} 키를 삭제했습니다.`)}>{state.kind === 'pending' ? '신청 지우기' : '삭제하기'}</button>
          </div>
        </div>
      )}
    </li>
  );
}

function ApplyForm({ onDone }: { onDone: (message: string) => void }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [period, setPeriod] = useState<Period>('90');
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(() => addDays(today(), 90));
  const [errors, setErrors] = useState<{ name?: string; desc?: string; period?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const start = period === 'custom' ? from : today();
  const end = period === 'custom' ? to : addDays(today(), Number(period));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const next = {
      name: !name.trim() ? 'API 이름을 적어 주세요.' : isValidApiKeyName(name) ? undefined : ALLOWED,
      desc: !desc.trim() ? '사용 목적을 적어 주세요.' : isValidApiKeyDesc(desc) ? undefined : `쉼표나 괄호 같은 기호는 빼 주세요. ${ALLOWED}`,
      period: start && end && end > start ? undefined : '종료일은 시작일보다 뒤여야 합니다.',
    };
    setErrors(next);
    if (next.name || next.desc || next.period) {
      window.setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy(true);
    const response = await createUserOpenApi({ keyName: name.trim(), keyDesc: desc.trim(), startDt: start, endDt: end });
    setBusy(false);
    if (!response.success) {
      handleApiResponse(response, undefined, (message) => setErrors({ form: message }));
      return;
    }
    setName('');
    setDesc('');
    setPeriod('90');
    onDone('신청했습니다. 담당자가 승인하면 이 목록에서 키를 확인할 수 있습니다.');
  };

  return (
    <form className="dc-form box" onSubmit={submit} noValidate>
      <Field label="API 이름" value={name} maxLength={NAME_MAX} placeholder="예: 편의시설 지도" count={`${name.length} / ${NAME_MAX}`} error={errors.name} onChange={(e: { target: { value: string } }) => setName(e.target.value)} />
      <Field multiline label="사용 목적" value={desc} maxLength={DESC_MAX} placeholder="만들려는 서비스와 예상 호출 횟수를 적어 주세요." count={`${desc.length} / ${DESC_MAX}`} help={ALLOWED} error={errors.desc} onChange={(e: { target: { value: string } }) => setDesc(e.target.value)} />
      <fieldset>
        <legend>이용 기간</legend>
        <Segment label="이용 기간" items={[{ value: '90', label: '90일' }, { value: '365', label: '1년' }, { value: 'custom', label: '직접 입력' }]} value={period} onChange={setPeriod} />
        {period === 'custom' && (
          <div className="dc-dates">
            <Field label="시작일" type="date" value={from} onChange={(e: { target: { value: string } }) => setFrom(e.target.value)} />
            <Field label="종료일" type="date" min={from} value={to} error={errors.period} onChange={(e: { target: { value: string } }) => setTo(e.target.value)} />
          </div>
        )}
        {end && end > start && <p className="dc-sub" aria-live="polite" style={{ marginTop: 12, fontSize: 15 }}>{period === 'custom' ? `${korean(start)}부터 ` : '오늘부터 '}{korean(end)}까지 씁니다.</p>}
      </fieldset>
      {errors.form && <p className="dc-alert" role="alert">{errors.form}</p>}
      <div className="dc-submit"><button type="submit" className="dc-btn pri" disabled={busy}>{busy ? '신청하는 중' : '신청하기'}</button></div>
    </form>
  );
}

export function OpenApiManagement() {
  const { data, loading, error, reload } = useAsyncData(() => getUserOpenApiList({}));
  const [panel, setPanel] = useState<Panel>(null);
  const [message, setMessage] = useState('');
  const keys = data?.authKeys ?? [];
  // 인증키는 한 사람에 하나씩 발급한다. 목록을 불러오기 전에는 신청을 막지 않는다.
  const canApply = keys.length === 0;

  const changed = (text: string) => {
    setMessage(text);
    void reload();
    const heading = document.getElementById('my-keys');
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div className="dc-wrap">
      <div className="dc-head">
        <div><h1>인증키</h1><p>발급받은 키를 확인하고 기간을 관리합니다.</p></div>
        {canApply && <Link className="dc-btn pri" to="#new">새 인증키 신청</Link>}
      </div>
      <section className="dc-keys">
        <h2 id="my-keys" tabIndex={-1}>내 인증키 {data && <span>{keys.length}개</span>}</h2>
        <p role="status" className="dc-okmsg" style={{ marginBottom: message ? 14 : 0 }}>{message}</p>
        {keys.length > 0 ? (
          <ul>{keys.map((item) => <KeyRow key={item.keyId} item={item} panel={panel} setPanel={setPanel} onChanged={changed} />)}</ul>
        ) : (
          <LoadState loading={loading} error={error} empty="쓸 수 있는 인증키가 없습니다. 아래에서 신청해 주세요." onRetry={reload} />
        )}
      </section>
      <section className="dc-apply">
        <div>
          <h2 id="new">{canApply ? '새 인증키 신청' : '인증키 쓰는 방법'}</h2>
          <p>{canApply ? '담당자가 사용 목적을 보고 승인합니다. 승인된 키는 위 목록에 나타납니다.' : '인증키는 한 사람에 하나씩 발급합니다. 다른 용도로 새로 신청하려면 지금 키를 먼저 삭제해 주세요.'}</p>
          <p>인증키는 비밀번호처럼 다루세요. 앱이나 웹 화면의 코드에 넣지 말고 서버에 보관해야 합니다. 요청에 넣는 방법은 <Link className="dc-link" to={`${ROUTES.PUBLIC.START}#first`}>시작하기</Link>에 있습니다.</p>
        </div>
        {canApply ? (
          <ApplyForm onDone={changed} />
        ) : (
          <div>
            <RequestExample curl={`curl "${OPEN_API_SERVER_URL}/api/v1/emp/obligation/status" \\\n  -H "X-API-KEY: {발급받은 인증키}"`} js={`const res = await fetch(\n  '${OPEN_API_SERVER_URL}/api/v1/emp/obligation/status',\n  { headers: { 'X-API-KEY': '{발급받은 인증키}' } }\n);\nconst { data } = await res.json();`} />
          </div>
        )}
      </section>
    </div>
  );
}
