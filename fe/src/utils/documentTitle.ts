import { matchPath } from 'react-router-dom';
import { ROUTES } from '../routes';

export const SITE_TITLE = '장애인 자립생활 지원 플랫폼 Open API 센터';
export const ADMIN_SITE_TITLE = 'Open API 센터 관리자';

const PAGE_TITLES: Array<[path: string, title: string]> = [
  [ROUTES.PUBLIC.ABOUT, 'OpenAPI센터 소개'],
  [ROUTES.PUBLIC.NOTICE, '공지사항'],
  [ROUTES.PUBLIC.NOTICE_DETAIL, '공지사항'],
  [ROUTES.PUBLIC.FAQ, 'FAQ'],
  [ROUTES.PUBLIC.QNA, 'Q&A'],
  [ROUTES.PUBLIC.QNA_DETAIL, 'Q&A'],
  [ROUTES.PUBLIC.TERMS, '이용약관'],
  [ROUTES.PUBLIC.PRIVACY, '개인정보처리방침'],
  [ROUTES.PUBLIC.LOGIN, '로그인'],
  [ROUTES.PUBLIC.REGISTER, '회원가입'],
  [ROUTES.USER.DASHBOARD, '대시보드'],
  [ROUTES.USER.QNA_CREATE, '문의하기'],
  [ROUTES.USER.QNA_HISTORY, '문의 내역'],
  [ROUTES.USER.OPEN_API_MANAGEMENT, 'API 인증키 관리'],
  [ROUTES.USER.PROFILE, '내 정보'],
];

/** 브라우저 탭에 표시할 제목. 관리자 화면은 이용자 화면과 구분되는 이름을 쓴다. */
export function getDocumentTitle(pathname: string): string {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return ADMIN_SITE_TITLE;
  const page = PAGE_TITLES.find(([path]) => matchPath(path, pathname));
  return page ? `${page[1]} | ${SITE_TITLE}` : SITE_TITLE;
}
