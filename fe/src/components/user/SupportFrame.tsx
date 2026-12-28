import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../routes';

const TABS = [
  [ROUTES.PUBLIC.FAQ, '자주 묻는 질문'],
  [ROUTES.PUBLIC.NOTICE, '공지사항'],
  [ROUTES.PUBLIC.QNA, '문의 게시판'],
];

/** 자주 묻는 질문, 공지사항, 문의 게시판이 함께 쓰는 틀 */
export default function SupportFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div className="dc-wrap">
      <h1>지원</h1>
      <p className="dc-lead">자주 묻는 질문과 공지를 확인하고, 문의를 남깁니다.</p>
      <nav className="dc-tabs" aria-label="지원 메뉴">
        {TABS.map(([to, label]) => <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined}>{label}</Link>)}
      </nav>
      {children}
      <div className="dc-ask">
        <div><strong>찾는 답이 없나요?</strong><p>문의를 남기면 담당자가 답변합니다.</p></div>
        <Link className="dc-btn md pri" to={ROUTES.USER.QNA_CREATE}>문의하기</Link>
      </div>
    </div>
  );
}
