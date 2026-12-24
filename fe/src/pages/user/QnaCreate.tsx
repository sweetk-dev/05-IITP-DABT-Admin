import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createUserQna } from '../../api';
import { Field, Segment } from '../../components/user/ui';
import { useQnaTypes } from '../../hooks/useQnaTypes';
import { ROUTES } from '../../routes';
import { handleApiResponse } from '../../utils/apiResponseHandler';

const TITLE_MAX = 600;
const CONTENT_MAX = 6000;
const bytes = (value: string) => new TextEncoder().encode(value).length;
// 한글은 한 글자에 3바이트를 쓴다.
const countText = (value: string, max: number) => `${Math.ceil(bytes(value) / 3)} / ${max / 3}자`;

export function QnaCreate() {
  const navigate = useNavigate();
  const location = useLocation();
  const { types, loading: typesLoading, error: typesError } = useQnaTypes();
  const [type, setType] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [writer, setWriter] = useState('');
  const [secret, setSecret] = useState(false);
  const [errors, setErrors] = useState<{ type?: string; title?: string; content?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const next = {
      type: type ? undefined : '문의 유형을 골라 주세요.',
      title: !title.trim() ? '제목을 적어 주세요.' : bytes(title) > TITLE_MAX ? '제목이 너무 깁니다. 200자 안으로 줄여 주세요.' : undefined,
      content: !content.trim() ? '내용을 적어 주세요.' : bytes(content) > CONTENT_MAX ? '내용이 너무 깁니다. 2,000자 안으로 줄여 주세요.' : undefined,
    };
    setErrors(next);
    if (next.type || next.title || next.content) {
      window.setTimeout(() => form.querySelector<HTMLElement>(next.type ? '.dc-seg button' : '[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy(true);
    const response = await createUserQna({ qnaType: type, title: title.trim(), content, secretYn: secret ? 'Y' : 'N', writerName: writer.trim() || undefined });
    setBusy(false);
    if (!response.success) {
      handleApiResponse(response, undefined, (message) => setErrors({ form: message }));
      return;
    }
    let target = (location.state as { returnTo?: string } | null)?.returnTo;
    target = sessionStorage.getItem('returnAfterCreate') ?? target;
    sessionStorage.removeItem('returnAfterCreate');
    navigate(target || (response.data?.qnaId ? `${ROUTES.PUBLIC.QNA}/${response.data.qnaId}` : ROUTES.USER.QNA_HISTORY), { replace: true });
  };

  return (
    <div className="dc-wrap dc-narrow">
      <div className="dc-head">
        <div><h1>문의하기</h1><p>요청 주소와 오류 코드를 함께 적으면 더 빨리 답할 수 있습니다. 인증키는 적지 마세요.</p></div>
        <Link className="dc-btn" to={ROUTES.USER.QNA_HISTORY}>내 문의 보기</Link>
      </div>
      <form className="dc-form" style={{ marginTop: 40 }} onSubmit={submit} noValidate>
        <fieldset aria-describedby={errors.type ? 'qna-type-error' : undefined}>
          <legend>문의 유형</legend>
          {types.length > 0 ? (
            <Segment label="문의 유형" items={types.map((code) => ({ value: code.codeId, label: code.codeNm }))} value={type} onChange={setType} />
          ) : (
            <p className="dc-sub">{typesLoading ? '유형을 불러오는 중입니다.' : typesError || '고를 수 있는 유형이 없습니다.'}</p>
          )}
          {errors.type && <p id="qna-type-error" className="dc-err" role="alert" style={{ marginTop: 8, fontSize: 15 }}>{errors.type}</p>}
        </fieldset>
        <Field label="제목" value={title} maxLength={200} count={countText(title, TITLE_MAX)} error={errors.title} onChange={(e: { target: { value: string } }) => setTitle(e.target.value)} />
        <Field multiline label="내용" rows={10} value={content} count={countText(content, CONTENT_MAX)} error={errors.content} onChange={(e: { target: { value: string } }) => setContent(e.target.value)} />
        <Field label="작성자명" optional value={writer} maxLength={50} autoComplete="nickname" help="게시판에는 가운데 글자를 가려서 표시합니다." onChange={(e: { target: { value: string } }) => setWriter(e.target.value)} />
        <label className="dc-check"><input type="checkbox" checked={secret} onChange={(e) => setSecret(e.target.checked)} />비공개로 남기기. 작성자와 담당자만 볼 수 있습니다.</label>
        {errors.form && <p className="dc-alert" role="alert">{errors.form}</p>}
        <div className="dc-submit">
          <button type="submit" className="dc-btn pri" disabled={busy}>{busy ? '등록하는 중' : '문의 등록'}</button>
          <Link className="dc-btn" to={ROUTES.PUBLIC.QNA}>취소</Link>
        </div>
      </form>
    </div>
  );
}
