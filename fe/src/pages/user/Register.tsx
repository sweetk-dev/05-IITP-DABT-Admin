import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isValidEmail } from '@iitp-dabt/common';
import { checkEmail, registerUser } from '../../api/user';
import { Field } from '../../components/user/ui';
import { usePasswordValidation } from '../../hooks/usePasswordValidation';
import { ROUTES } from '../../routes';

type Errors = { name?: string; email?: string; password?: string; confirm?: string; form?: string };

export default function Register() {
  const navigate = useNavigate();
  const pw = usePasswordValidation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [checkedEmail, setCheckedEmail] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState<'' | 'check' | 'submit'>('');
  const address = email.trim();
  const available = !!address && checkedEmail === address;

  const verifyEmail = async () => {
    if (!isValidEmail(address)) {
      setErrors((prev) => ({ ...prev, email: '이메일 형식으로 입력해 주세요.' }));
      return;
    }
    setBusy('check');
    const response = await checkEmail(address);
    setBusy('');
    const ok = !!response.success && !!response.data?.isAvailable;
    setCheckedEmail(ok ? address : '');
    setErrors((prev) => ({ ...prev, email: ok ? undefined : response.errorMessage || '이미 사용 중인 이메일입니다.' }));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const next: Errors = {
      name: name.trim() ? undefined : '이름을 입력해 주세요.',
      email: !isValidEmail(address) ? '이메일 형식으로 입력해 주세요.' : available ? undefined : '이메일 중복 확인을 눌러 주세요.',
      password: pw.password ? pw.passwordError || undefined : '비밀번호를 입력해 주세요.',
      confirm: pw.confirmPassword ? pw.confirmPasswordError || undefined : '비밀번호를 한 번 더 입력해 주세요.',
    };
    setErrors(next);
    if (next.name || next.email || next.password || next.confirm) {
      window.setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy('submit');
    const response = await registerUser({ email: address, password: pw.password, name: name.trim(), affiliation: affiliation.trim() });
    setBusy('');
    if (response.success) navigate(ROUTES.PUBLIC.LOGIN, { replace: true, state: { registered: true } });
    else setErrors({ form: response.errorMessage || '가입하지 못했습니다. 잠시 뒤 다시 시도해 주세요.' });
  };

  return (
    <div className="dc-wrap dc-form-page">
      <h1>회원가입</h1>
      <p className="dc-lead">가입하면 인증키를 신청하고 문의를 남길 수 있습니다.</p>
      <form className="dc-form" onSubmit={submit} noValidate>
        <Field label="이름" autoComplete="name" value={name} error={errors.name} onChange={(e: { target: { value: string } }) => setName(e.target.value)} />
        <Field
          label="이메일"
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          ok={available ? '사용할 수 있는 이메일입니다.' : undefined}
          onChange={(e: { target: { value: string } }) => setEmail(e.target.value)}
          side={<button type="button" className="dc-btn md" disabled={busy !== ''} onClick={verifyEmail}>{busy === 'check' ? '확인하는 중' : '중복 확인'}</button>}
        />
        <Field label="비밀번호" type="password" autoComplete="new-password" value={pw.password} help="영문자, 숫자, 특수문자를 넣어 8자 이상" error={pw.passwordError || (pw.password ? undefined : errors.password)} onChange={(e: { target: { value: string } }) => pw.setPassword(e.target.value)} />
        <Field label="비밀번호 확인" type="password" autoComplete="new-password" value={pw.confirmPassword} error={pw.confirmPasswordError || (pw.confirmPassword ? undefined : errors.confirm)} onChange={(e: { target: { value: string } }) => pw.setConfirmPassword(e.target.value)} />
        <Field label="소속" optional autoComplete="organization" placeholder="회사, 기관, 학교, 단체 등" value={affiliation} onChange={(e: { target: { value: string } }) => setAffiliation(e.target.value)} />
        <p className="dc-small">가입하기 전에 <Link className="dc-link" to={ROUTES.PUBLIC.TERMS}>이용약관</Link>과 <Link className="dc-link" to={ROUTES.PUBLIC.PRIVACY}>개인정보처리방침</Link>을 확인해 주세요.</p>
        {errors.form && <p className="dc-alert" role="alert">{errors.form}</p>}
        <div className="dc-submit"><button type="submit" className="dc-btn pri" disabled={busy !== ''}>{busy === 'submit' ? '가입하는 중' : '가입하기'}</button></div>
      </form>
      <p className="end">이미 계정이 있으면 <Link className="dc-link" to={ROUTES.PUBLIC.LOGIN}>로그인</Link>해 주세요.</p>
    </div>
  );
}
