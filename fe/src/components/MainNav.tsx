import { Box } from '@mui/material';
import { NavLink } from 'react-router-dom';
import { ROUTES } from '../routes';

const MENU = [
  { to: ROUTES.PUBLIC.ABOUT, label: '센터 소개' },
  { to: ROUTES.PUBLIC.NOTICE, label: '공지사항' },
  { to: ROUTES.PUBLIC.FAQ, label: 'FAQ' },
  { to: ROUTES.PUBLIC.QNA, label: 'Q&A' },
];

/** 이용자 화면 주 메뉴. 좁은 화면에서는 로고 아래 줄로 내려간다. */
export default function MainNav() {
  return (
    <Box
      component="nav"
      id="appbar-main-nav"
      aria-label="주 메뉴"
      sx={{ order: { xs: 3, md: 0 }, width: { xs: '100%', md: 'auto' }, flexGrow: { md: 1 }, ml: { md: 4 } }}
    >
      <Box component="ul" sx={{ display: 'flex', gap: { xs: 0, md: 1 }, m: 0, p: 0, listStyle: 'none', justifyContent: { xs: 'space-between', md: 'flex-start' } }}>
        {MENU.map(({ to, label }) => (
          <li key={to}>
            <Box
              component={NavLink}
              to={to}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 44,
                minWidth: 44,
                px: { xs: 1, md: 2 },
                color: 'text.primary',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                textDecoration: 'none',
                borderBottom: '3px solid transparent',
                '&:hover': { color: 'primary.main' },
                '&.active': { color: 'primary.main', borderBottomColor: 'primary.main' }
              }}
            >
              {label}
            </Box>
          </li>
        ))}
      </Box>
    </Box>
  );
}
