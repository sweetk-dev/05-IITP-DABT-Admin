import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { isValidEmail } from '@iitp-dabt/common';
import { loginUser } from '../../api';
import { Field } from '../../components/user/ui';
import { ROUTES, RouteUtils } from '../../routes';
import { isUserAuthenticated } from '../../store/auth';
import { clearLoginInfoByType } from '../../store/user';
import { handleApiResponse } from '../../utils/apiResponseHandler';

type FromState = { from?: string | { pathname: string; search?: string; hash?: string } } | null;

/** 로그인 전에 보려던 화면. 만료로 돌아온 경우에는 세션에 저장한 주소를 먼저 쓴다. */
function takeReturnPath(state: FromState): string {
  const saved = sessionStorage.getItem('returnTo');
  sessionStorage.removeItem('returnTo');
  if (saved) return RouteUtils.getRelativePath(saved);
  const from = state?.from;
  if (typeof from === 'string') return from;
  if (from) return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`;
  return ROUTES.USER.OPEN_API_MANAGEMENT;
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const state = location.state as FromState & { registered?: boolean };

  useEffect(() => {
    if (isUserAuthenticated()) navigate(takeReturnPath(state), { replace: true });
    // 들어올 때 한 번만 확인한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const next = {
      email: isValidEmail(email.trim()) ? undefined : '이메일 형식으로 입력해 주세요.',
      password: password ? undefined : '비밀번호를 입력해 주세요.',
    };
    setErrors(next);
    if (next.email || next.password) {
      window.setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy(true);
    clearLoginInfoByType('A');
    const response = await loginUser({ email: email.trim(), password });
    setBusy(false);
    handleApiResponse(
      response,
      () => navigate(takeReturnPath(state), { replace: true }),
      (message) => setErrors({ form: message })
    );
  };

  return (
    <div className="dc-wrap dc-form-page">
      <h1>로그인</h1>
      <p className="dc-lead">{state?.registered ? '가입했습니다. 가입한 이메일로 로그인해 주세요.' : '인증키 신청과 문의에는 로그인이 필요합니다.'}</p>
      <form className="dc-form" onSubmit={submit} noValidate>
        <Field label="이메일" type="email" autoComplete="username" value={email} error={errors.email} onChange={(e: { target: { value: string } }) => setEmail(e.target.value)} />
        <Field label="비밀번호" type="password" autoComplete="current-password" value={password} error={errors.password} onChange={(e: { target: { value: string } }) => setPassword(e.target.value)} />
        {errors.form && <p className="dc-alert" role="alert">{errors.form}</p>}
        <div className="dc-submit"><button type="submit" className="dc-btn pri" disabled={busy}>{busy ? '로그인하는 중' : '로그인'}</button></div>
      </form>
      <p className="end">계정이 없으면 <Link className="dc-link" to={ROUTES.PUBLIC.REGISTER}>회원가입</Link>을 해 주세요.</p>
    </div>
  );
}
