import { Box, Typography, IconButton } from '@mui/material';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import { Link as RouterLink } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';
import { alpha } from '@mui/material/styles';

export function HomeIconButton({ to = '/' }: { to?: string; theme?: 'user' | 'admin' }) {
  const muiTheme = useTheme();
  const primary = muiTheme.palette.primary.main;
  
  return (
    <IconButton
      id="home-icon-button"
      component={RouterLink}
      to={to}
      aria-label="홈"
      sx={{
        background: alpha(primary, 0.12),
        color: primary,
        borderRadius: '50%',
        boxShadow: 1,
        p: 0.9,
        mr: 1,
        transition: 'all 0.2s',
        '&:hover': { 
          boxShadow: 2, 
          background: alpha(primary, 0.25),
          opacity: 0.8
        },
        height: { xs: 44, md: 46 },
        width: { xs: 44, md: 46 },
        minWidth: 0,
      }}
    >
      <HomeOutlinedIcon id="home-icon" sx={{ fontSize: { xs: 22, md: 26 } }} />
    </IconButton>
  );
}

export function Logo({ serviceName, to = '/' }: { serviceName: string; to?: string; theme?: 'user' | 'admin' }) {
  const muiTheme = useTheme();
  const text = muiTheme.palette.text.primary;
  
  return (
    <Box 
      id="appbar-logo-container"
      component={RouterLink}
      to={to}
      aria-label={`${serviceName} 홈`}
      sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
    >
      <img 
        id="appbar-logo-image"
        src={`${import.meta.env.BASE_URL}iitp_cms_logo_img_1.png`}
        alt=""
        style={{ height: 56, marginRight: 12 }} 
      />
      <Typography 
        id="appbar-logo-text"
        variant="h6"
        component="span"
        noWrap 
        sx={{ color: text, fontWeight: 700, fontSize: { xs: '1.2rem', md: '1.4rem' } }}
      >
        {serviceName}
      </Typography>
    </Box>
  );
}

export function DashboardIconButton({ to = '/dashbd' }: { to?: string; theme?: 'user' | 'admin' }) {
  const muiTheme = useTheme();
  const primary = muiTheme.palette.primary.main;
  
  return (
    <IconButton
      id="dashboard-icon-button"
      component={RouterLink}
      to={to}
      aria-label="대시보드"
      sx={{
        background: alpha(primary, 0.12),
        color: primary,
        borderRadius: '50%',
        boxShadow: 1,
        p: 0.9,
        mr: 1,
        transition: 'all 0.2s',
        '&:hover': { 
          boxShadow: 2, 
          background: alpha(primary, 0.25),
          opacity: 0.8
        },
        height: { xs: 44, md: 46 },
        width: { xs: 44, md: 46 },
        minWidth: 0,
      }}
    >
      <DashboardOutlinedIcon id="dashboard-icon" sx={{ fontSize: { xs: 22, md: 26 } }} />
    </IconButton>
  );
} 