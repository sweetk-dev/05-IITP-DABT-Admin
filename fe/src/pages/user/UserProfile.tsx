import { useEffect, useState, type FormEvent } from 'react';
import type { UserProfileRes } from '@iitp-dabt/common';
import { changeUserPassword, getUserProfile, updateUserProfile } from '../../api/user';
import { Field, LoadState, dotDate } from '../../components/user/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { usePasswordValidation } from '../../hooks/usePasswordValidation';

type Result = { ok: boolean; text: string } | null;

function ResultText({ result }: { result: Result }) {
  return <span role="status" className={result?.ok ? 'dc-okmsg' : 'dc-err'}>{result?.text}</span>;
}

function ProfileSection({ profile }: { profile: UserProfileRes }) {
  const [name, setName] = useState(profile.name);
  const [affiliation, setAffiliation] = useState(profile.affiliation ?? '');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setResult(null);
    setError(name.trim() ? '' : '이름을 입력해 주세요.');
    if (!name.trim()) return;
    setBusy(true);
    const response = await updateUserProfile({ name: name.trim(), affiliation: affiliation.trim() });
    setBusy(false);
    setResult(response.success ? { ok: true, text: '저장했습니다.' } : { ok: false, text: response.errorMessage || '저장하지 못했습니다.' });
  };

  return (
    <section className="dc-block">
      <h2>기본 정보</h2>
      <dl className="dc-dl">
        <div><dt>이메일</dt><dd>{profile.email}</dd></div>
        <div><dt>가입일</dt><dd>{dotDate(profile.createdAt)}</dd></div>
      </dl>
      <form className="dc-form" onSubmit={submit} noValidate style={{ marginTop: 28 }}>
        <Field label="이름" autoComplete="name" value={name} error={error} onChange={(e: { target: { value: string } }) => setName(e.target.value)} />
        <Field label="소속" optional autoComplete="organization" value={affiliation} onChange={(e: { target: { value: string } }) => setAffiliation(e.target.value)} />
        <div className="dc-submit"><button type="submit" className="dc-btn md pri" disabled={busy}>저장</button><ResultText result={result} /></div>
      </form>
    </section>
  );
}

function PasswordSection() {
  const pw = usePasswordValidation();
  const [current, setCurrent] = useState('');
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setResult(null);
    const next = {
      current: current ? undefined : '지금 쓰는 비밀번호를 입력해 주세요.',
      next: pw.password ? pw.passwordError || undefined : '새 비밀번호를 입력해 주세요.',
      confirm: pw.confirmPassword ? pw.confirmPasswordError || undefined : '새 비밀번호를 한 번 더 입력해 주세요.',
    };
    setErrors(next);
    if (next.current || next.next || next.confirm) return;
    setBusy(true);
    const response = await changeUserPassword({ currentPassword: current, newPassword: pw.password });
    setBusy(false);
    if (response.success) {
      setCurrent('');
      pw.reset();
      setResult({ ok: true, text: '비밀번호를 바꿨습니다.' });
    } else {
      setResult({ ok: false, text: response.errorMessage || '비밀번호를 바꾸지 못했습니다.' });
    }
  };

  return (
    <section className="dc-block">
      <h2>비밀번호 바꾸기</h2>
      <form className="dc-form" onSubmit={submit} noValidate>
        <Field label="현재 비밀번호" type="password" autoComplete="current-password" value={current} error={current ? undefined : errors.current} onChange={(e: { target: { value: string } }) => setCurrent(e.target.value)} />
        <Field label="새 비밀번호" type="password" autoComplete="new-password" help="영문자, 숫자, 특수문자를 넣어 8자 이상" value={pw.password} error={pw.passwordError || (pw.password ? undefined : errors.next)} onChange={(e: { target: { value: string } }) => pw.setPassword(e.target.value)} />
        <Field label="새 비밀번호 확인" type="password" autoComplete="new-password" value={pw.confirmPassword} error={pw.confirmPasswordError || (pw.confirmPassword ? undefined : errors.confirm)} onChange={(e: { target: { value: string } }) => pw.setConfirmPassword(e.target.value)} />
        <div className="dc-submit"><button type="submit" className="dc-btn md" disabled={busy}>비밀번호 바꾸기</button><ResultText result={result} /></div>
      </form>
    </section>
  );
}

export default function UserProfile() {
  const { data, loading, error, reload } = useAsyncData(() => getUserProfile());
  const [profile, setProfile] = useState<UserProfileRes>();
  useEffect(() => {
    if (data?.email) setProfile(data);
  }, [data]);

  return (
    <div className="dc-wrap" style={{ maxWidth: 680 }}>
      <h1>내 정보</h1>
      {profile ? (
        <><ProfileSection profile={profile} /><PasswordSection /></>
      ) : (
        <LoadState loading={loading || !!data} error={error} empty="회원 정보를 찾을 수 없습니다." onRetry={reload} />
      )}
    </div>
  );
}
