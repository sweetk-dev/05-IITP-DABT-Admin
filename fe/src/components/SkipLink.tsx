import { Box } from '@mui/material';

/** 본문 바로가기. 평소에는 화면 밖에 두고 키보드 초점을 받을 때만 보여 준다. */
export default function SkipLink({ targetId }: { targetId: string }) {
  return (
    <Box
      component="a"
      id="skip-link"
      href={`#${targetId}`}
      onClick={(e: React.MouseEvent) => {
        e.preventDefault();
        document.getElementById(targetId)?.focus();
      }}
      sx={{
        position: 'fixed',
        top: 8,
        left: 8,
        zIndex: 1400,
        display: 'inline-flex',
        alignItems: 'center',
        minHeight: 44,
        px: 2.5,
        borderRadius: 1,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        fontWeight: 700,
        textDecoration: 'none',
        transform: 'translateY(-200%)',
        '&:focus': { transform: 'none', outline: '3px solid', outlineColor: 'text.primary', outlineOffset: 2 }
      }}
    >
      본문 바로가기
    </Box>
  );
}
