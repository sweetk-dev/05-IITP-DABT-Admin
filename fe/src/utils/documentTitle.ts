import { matchPath } from 'react-router-dom';
import { ROUTES } from '../routes';

export const SITE_TITLE = 'DABT 개발자센터';
export const ADMIN_SITE_TITLE = 'Open API 센터 관리자';

const PAGE_TITLES: Array<[path: string, title: string]> = [
  [ROUTES.PUBLIC.START, '시작하기'],
  [ROUTES.PUBLIC.DOCS, 'API 문서'],
  [ROUTES.PUBLIC.DOCS_CATEGORY, 'API 문서'],
  [ROUTES.PUBLIC.DOCS_OPERATION, 'API 문서'],
  [ROUTES.PUBLIC.ABOUT, '센터 소개'],
  [ROUTES.PUBLIC.NOTICE, '공지사항'],
  [ROUTES.PUBLIC.NOTICE_DETAIL, '공지사항'],
  [ROUTES.PUBLIC.FAQ, '자주 묻는 질문'],
  [ROUTES.PUBLIC.QNA, '문의 게시판'],
  [ROUTES.PUBLIC.QNA_DETAIL, '문의 게시판'],
  [ROUTES.PUBLIC.TERMS, '이용약관'],
  [ROUTES.PUBLIC.PRIVACY, '개인정보처리방침'],
  [ROUTES.PUBLIC.LOGIN, '로그인'],
  [ROUTES.PUBLIC.REGISTER, '회원가입'],
  [ROUTES.USER.QNA_CREATE, '문의하기'],
  [ROUTES.USER.QNA_HISTORY, '내 문의'],
  [ROUTES.USER.OPEN_API_MANAGEMENT, '인증키'],
  [ROUTES.USER.PROFILE, '내 정보'],
];

/** 브라우저 탭에 표시할 제목. 관리자 화면은 이용자 화면과 구분되는 이름을 쓴다. */
export function getDocumentTitle(pathname: string): string {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return ADMIN_SITE_TITLE;
  const page = PAGE_TITLES.find(([path]) => matchPath(path, pathname));
  return page ? `${page[1]} | ${SITE_TITLE}` : SITE_TITLE;
}
