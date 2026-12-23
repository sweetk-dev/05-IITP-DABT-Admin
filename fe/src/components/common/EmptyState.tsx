import { Box, Typography } from '@mui/material';
import { InfoOutlined } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';

interface EmptyStateProps {
	message?: string;
	icon?: React.ReactNode;
	minHeight?: number; // 컨텐츠 영역 최소 높이 (기본값 상향)
	compact?: boolean; // 여러 구역이 나란한 화면에서 쓰는 낮은 상자
	children?: React.ReactNode; // 액션 버튼 등 추가 콘텐츠
}

export default function EmptyState({ 
	message = '데이터가 없습니다.', 
	icon,
	minHeight = 600,
	compact = false,
	children
}: EmptyStateProps) {
	const muiTheme = useTheme();

  return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				py: compact ? 2 : 8,
				px: compact ? 1 : 4,
				textAlign: 'center',
				minHeight: compact ? 0 : minHeight
			}}
		>
			{compact ? null : icon || (
				<InfoOutlined sx={{ fontSize: 48, color: muiTheme.palette.text.secondary, mb: 2, opacity: 0.6 }} />
			)}
			<Typography
				variant="body1"
				sx={{
					color: muiTheme.palette.text.secondary,
					opacity: 0.8,
					fontWeight: 600,
					fontSize: compact ? 16 : { xs: 18, md: 20 }
				}}
			>
				{message}
			</Typography>
			{children ? (
				<Box sx={{ mt: 3 }}>
					{children}
				</Box>
			) : null}
		</Box>
	);
} 