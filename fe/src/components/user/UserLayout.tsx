import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '../../styles/user.css';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { logoutUser } from '../../api';
import { ROUTES } from '../../routes';
import { isUserAuthenticated, validateAndCleanTokens } from '../../store/auth';
import { clearLoginInfoByType } from '../../store/user';
import { getDocumentTitle } from '../../utils/documentTitle';
import { Icon } from './ui';

const SUPPORT_PATHS: string[] = [ROUTES.PUBLIC.FAQ, ROUTES.PUBLIC.NOTICE, ROUTES.PUBLIC.QNA];

const MENU = [
  { label: '시작하기', to: ROUTES.PUBLIC.START, match: [ROUTES.PUBLIC.START] },
  { label: 'API 문서', to: ROUTES.PUBLIC.DOCS, match: [ROUTES.PUBLIC.DOCS] },
  { label: '인증키', to: ROUTES.USER.OPEN_API_MANAGEMENT, match: [ROUTES.USER.OPEN_API_MANAGEMENT] },
  { label: '지원', to: ROUTES.PUBLIC.FAQ, match: [...SUPPORT_PATHS, '/user/qna'] },
];

const isUnder = (pathname: string, bases: string[]) => bases.some((base) => pathname === base || pathname.startsWith(`${base}/`));

function SearchBox({ onDone }: { onDone?: () => void }) {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    navigate(`${ROUTES.PUBLIC.DOCS}?q=${encodeURIComponent(value.trim())}`);
    setValue('');
    onDone?.();
  };
  return (
    <form role="search" aria-label="사이트" className="dc-find" onSubmit={submit}>
      <Icon name="search" size={18} />
      <input type="search" aria-label="API 검색" placeholder="API 이름으로 검색" value={value} onChange={(e) => setValue(e.target.value)} />
    </form>
  );
}

export default function UserLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const loggedIn = isUserAuthenticated();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const previousPath = useRef(location.pathname);

  useLayoutEffect(() => {
    document.body.classList.add('dc-body');
    return () => document.body.classList.remove('dc-body');
  }, []);

  useEffect(() => {
    validateAndCleanTokens();
  }, []);

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname);
    setMenuOpen(false);
    setAccountOpen(false);
    const from = previousPath.current;
    previousPath.current = location.pathname;
    if (from === location.pathname) return;
    // 지원 화면의 탭끼리 옮길 때는 보던 위치와 초점을 유지한다.
    if (SUPPORT_PATHS.includes(from) && SUPPORT_PATHS.includes(location.pathname)) return;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }, [location.key, location.hash]);

  useEffect(() => {
    if (!accountOpen && !menuOpen) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return;
        const opener = document.querySelector<HTMLElement>('[data-opener][aria-expanded="true"]');
        setAccountOpen(false);
        setMenuOpen(false);
        opener?.focus();
      } else if (accountOpen && !accountRef.current?.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('keydown', close);
    document.addEventListener('mousedown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('mousedown', close);
    };
  }, [accountOpen, menuOpen]);

  const logout = async () => {
    try {
      await logoutUser({});
    } finally {
      clearLoginInfoByType('U');
      setAccountOpen(false);
      setMenuOpen(false);
      navigate(ROUTES.PUBLIC.HOME, { replace: true });
    }
  };

  const links = MENU.map((item) => {
    const on = isUnder(location.pathname, item.match);
    return <Link key={item.to} to={item.to} className={on ? 'dc-on' : undefined} aria-current={on ? 'true' : undefined}>{item.label}</Link>;
  });

  return (
    <div className="dc">
      <a className="dc-skip" href="#main-content" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>본문 바로가기</a>
      <header className="dc-top">
        <div className="dc-top-in">
          <Link to={ROUTES.PUBLIC.HOME} className="dc-logo"><strong>DABT</strong> 개발자센터</Link>
          <nav className="dc-nav" aria-label="주 메뉴">{links}</nav>
          <div className="dc-tools">
            <SearchBox />
            {loggedIn ? (
              <div className="dc-acct" ref={accountRef}>
                <button type="button" data-opener aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}>내 계정<Icon name="down" size={16} /></button>
                {accountOpen && (
                  <div className="dc-menu">
                    <Link to={ROUTES.USER.PROFILE}>내 정보</Link>
                    <Link to={ROUTES.USER.QNA_HISTORY}>내 문의</Link>
                    <button type="button" onClick={logout}>로그아웃</button>
                  </div>
                )}
              </div>
            ) : (
              <NavLink to={ROUTES.PUBLIC.LOGIN}>로그인</NavLink>
            )}
          </div>
          <button type="button" className="dc-burger" data-opener aria-expanded={menuOpen} aria-label="메뉴" onClick={() => setMenuOpen(!menuOpen)}>
            <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
          </button>
        </div>
        {menuOpen && (
          <div className="dc-drop">
            <SearchBox onDone={() => setMenuOpen(false)} />
            <nav aria-label="주 메뉴">
              {links}
              {loggedIn ? (
                <>
                  <Link to={ROUTES.USER.PROFILE}>내 정보</Link>
                  <Link to={ROUTES.USER.QNA_HISTORY}>내 문의</Link>
                  <button type="button" className="item" onClick={logout}>로그아웃</button>
                </>
              ) : (
                <Link to={ROUTES.PUBLIC.LOGIN}>로그인</Link>
              )}
            </nav>
          </div>
        )}
      </header>
      <main id="main-content" ref={mainRef} tabIndex={-1} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Outlet />
      </main>
      <footer className="dc-foot">
        <div>
          <Link to={ROUTES.PUBLIC.ABOUT}>센터 소개</Link>
          <Link to={ROUTES.PUBLIC.TERMS}>이용약관</Link>
          <Link to={ROUTES.PUBLIC.PRIVACY} className="dc-strong">개인정보처리방침</Link>
          <span>© 2025 DABT. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
