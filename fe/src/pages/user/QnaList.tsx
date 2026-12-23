import { useState, useEffect } from 'react';
import { Box, Typography, Stack, Chip } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Visibility as VisibilityIcon } from '@mui/icons-material';
import StatusChip from '../../components/common/StatusChip';
import QnaTypeChip from '../../components/common/QnaTypeChip';
import ThemedButton from '../../components/common/ThemedButton';
import { Add as AddIcon } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import ThemedCard from '../../components/common/ThemedCard';
import ListItemCard from '../../components/common/ListItemCard';
import CommonToast from '../../components/CommonToast';
import ListScaffold from '../../components/common/ListScaffold';
import SelectField from '../../components/common/SelectField';
import { useQuerySync } from '../../hooks/useQuerySync';
import { useErrorHandler, type UseErrorHandlerResult } from '../../hooks/useErrorHandler';
import { PAGINATION } from '../../constants/pagination';
import { SPACING } from '../../constants/spacing';
import { useDataFetching } from '../../hooks/useDataFetching';
import { usePagination } from '../../hooks/usePagination';
import { getUserQnaList, getUserQnaListByType, getCommonCodesByGroupId } from '../../api';
import { isUserAuthenticated } from '../../store/auth';
import { formatLocaleDate } from '../../utils/date';
import {COMMON_CODE_GROUPS} from '@iitp-dabt/common';

export default function QnaList() {
  const [toast, setToast] = useState<{ open: boolean; message: string; severity?: 'success' | 'error' | 'warning' | 'info' } | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const muiTheme = useTheme();
  const colors = {
    primary: muiTheme.palette.primary.main,
    border: muiTheme.palette.divider,
    text: muiTheme.palette.text.primary,
    textSecondary: muiTheme.palette.text.secondary,
    background: muiTheme.palette.background.default,
  } as const;

  const [qnaType, setQnaType] = useState<string>('ALL');
  const [qnaTypeOptions, setQnaTypeOptions] = useState<{ value: string; label: string }[]>([
    { value: 'ALL', label: '전체' }
  ]);
  
  const pagination = usePagination({ initialLimit: PAGINATION.DEFAULT_PAGE_SIZE });
  const { query, setQuery } = useQuerySync({ page: 1, limit: pagination.pageSize, qnaType: 'ALL', search: '', status: '', sort: 'createdAt-desc' });
  const errorHandler: UseErrorHandlerResult = useErrorHandler();

  // sync query → pagination/state
  useEffect(() => {
    const qp = Number(query.page) || 1;
    if (qp !== pagination.currentPage) pagination.handlePageChange(qp);
    const ql = Number(query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    if (ql !== pagination.pageSize) pagination.handlePageSizeChange(ql);
    if ((query.qnaType || 'ALL') !== qnaType) setQnaType((query.qnaType as string) || 'ALL');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.page, query.limit, query.qnaType]);

  const { data: qnaTypeCodes, isLoading: qnaTypeLoading } = useDataFetching({ fetchFunction: () => getCommonCodesByGroupId(COMMON_CODE_GROUPS.QNA_TYPE), autoFetch: true });

  useEffect(() => {
    if (qnaTypeCodes) {
      const codes = (qnaTypeCodes as any).codes || [];
      const options = [ { value: 'ALL', label: '전체' }, ...codes.map((code: any) => ({ value: code.codeId, label: code.codeNm })) ];
      setQnaTypeOptions(options);
    }
  }, [qnaTypeCodes]);

  const { data: qnaData, isLoading, isEmpty, isError } = useDataFetching({
    fetchFunction: () => (qnaType === 'ALL'
      ? getUserQnaList({ page: pagination.currentPage, limit: pagination.pageSize, search: (query.search as any) || undefined, sort: (query.sort as any) || 'createdAt-desc' })
      : getUserQnaListByType(qnaType, { page: pagination.currentPage, limit: pagination.pageSize })),
    dependencies: [pagination.currentPage, pagination.pageSize, qnaType, query.search, query.sort],
    autoFetch: true,
    onError: (msg) => errorHandler.setInlineError(msg)
  });

  useEffect(() => { if (qnaData) pagination.handlePageSizeChange(qnaData.limit); }, [qnaData]);

  const handlePageChange = (page: number) => { pagination.handlePageChange(page); setQuery({ page }, { replace: true }); };
  const handleQnaTypeChange = (newQnaType: string) => { setQnaType(newQnaType); setQuery({ qnaType: newQnaType, page: 1 }); pagination.handlePageChange(1); };
  const handleQnaClick = (qna: any) => {
    const isSecret = qna.secretYn === 'Y';
    const isOwner = !!(qna as any).isMine;
    if (isSecret && !isOwner) {
      setToast({ open: true, message: '비공개 질문입니다. 작성자만 상세를 볼 수 있습니다.', severity: 'info' });
      return;
    }
    navigate(`/qna/${qna.qnaId}`);
  };

  const formatDate = (dateString: string) => formatLocaleDate(dateString);
  const maskAuthorName = (name: string) => (name.length <= 2 ? name : name.charAt(0) + '*'.repeat(name.length - 2) + name.charAt(name.length - 1));

  const handleCreateQna = () => {
    const isLoggedIn = isUserAuthenticated();
    const currentPath = location.pathname + (location.search || '');
    if (!isLoggedIn) {
      try { sessionStorage.setItem('returnTo', '/user/qna/create'); } catch (e) { console.debug('[ignored]', e); }
      try { sessionStorage.setItem('returnAfterCreate', currentPath); } catch (e) { console.debug('[ignored]', e); }
      navigate('/login', { state: { from: '/user/qna/create' } });
      return;
    }
    try { sessionStorage.setItem('returnAfterCreate', currentPath); } catch (e) { console.debug('[ignored]', e); }
    navigate('/user/qna/create', { state: { returnTo: currentPath } });
  };

  return (
    <Box id="qna-list-page" sx={{ minHeight: '100vh', background: colors.background, py: SPACING.LARGE }}>
      <Box id="qna-list-container" sx={{ mx: 'auto', px: { xs: SPACING.MEDIUM, md: SPACING.LARGE } }}>
        {errorHandler.InlineError}

        <ListScaffold
          title="Q&A"
          onBack={() => navigate('/')}
          actionsRight={(
            <ThemedButton
              id="qna-create-button"
              variant="primary"
              size="small"
              startIcon={<AddIcon />}
              onClick={handleCreateQna}
              buttonSize="cta"
            >
              문의하기
            </ThemedButton>
          )}
          search={{ value: (query.search as string) || '', onChange: (v)=> setQuery({ search: v, page: 1 }), placeholder: '제목/내용 검색' }}
          filters={[{ label: '정렬', value: (query.sort as string) || 'createdAt-desc', options: [
            { value: 'createdAt-desc', label: '등록순(최신)' },
            { value: 'hit-desc', label: '조회수순' }
          ], onChange: (v: string) => setQuery({ sort: v || 'createdAt-desc', page: 1 }) }]}
          total={qnaData?.total}
          loading={isLoading}
          errorText={isError ? 'Q&A를 불러오는 중 오류가 발생했습니다.' : ''}
          emptyText={isEmpty ? '등록된 Q&A가 없습니다.' : ''}
          preContent={(
            <ThemedCard id="qna-type-card" sx={{ mb: SPACING.LARGE }}>
              <Box id="qna-type-card-body" sx={{ p: SPACING.LARGE }}>
                <Typography id="qna-type-title" variant="h6" component="h2" sx={{ color: colors.text, mb: SPACING.MEDIUM, fontWeight: 500 }}>Q&A 유형 선택</Typography>
                <Box id="qna-type-select">
                  <SelectField value={qnaType} onChange={handleQnaTypeChange} options={qnaTypeOptions} label="Q&A 유형" disabled={qnaTypeLoading} />
                </Box>
              </Box>
            </ThemedCard>
          )}
          pagination={{ page: pagination.currentPage, totalPages: qnaData?.totalPages || 0, onPageChange: handlePageChange, pageSize: pagination.pageSize, onPageSizeChange: (size)=>{ pagination.handlePageSizeChange(size); setQuery({ limit: size, page: 1 }); } }}
        >
          {isLoading || isError || isEmpty ? null : (
            <Stack id="qna-list-stack" spacing={1.25}>
              {qnaData?.items.map((qna: any) => (
                <ListItemCard id={`qna-item-${qna.qnaId}`} key={qna.qnaId} onClick={() => handleQnaClick(qna)}>
                  <Box id={`qna-item-header-${qna.qnaId}`} sx={{ display: 'flex', alignItems: 'center', mb: 0.5, flexWrap: 'wrap' }}>
                    <Box component="span" sx={{ mr: 1, mb: 0.5 }}>
                      <QnaTypeChip id={`qna-item-type-${qna.qnaId}`} typeId={qna.qnaType} size="small" label={qnaTypeOptions.find(o=>o.value===qna.qnaType)?.label} />
                    </Box>
                    <Chip id={`qna-item-status-${qna.qnaId}`} label={qna.answeredYn === 'Y' ? '완료' : '대기'} color={qna.answeredYn === 'Y' ? 'success' : 'warning'} size="small" sx={{ mr: 1, mb: 0.5 }} />
                    {qna.secretYn === 'Y' && (<StatusChip kind="private" />)}
                    <Typography id={`qna-item-date-${qna.qnaId}`} variant="caption" sx={{ color: colors.textSecondary, ml: 'auto', mb: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                      {formatDate(qna.createdAt)}
                      {typeof (qna as any).hitCnt === 'number' && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, marginLeft: 8 }}>
                          <VisibilityIcon sx={{ fontSize: 16, opacity: 0.7 }} />
                          {(qna as any).hitCnt}
                        </span>
                      )}
                    </Typography>
                  </Box>
                  <Typography id={`qna-item-title-${qna.qnaId}`} variant="subtitle1" component="h2" sx={{ color: colors.text, fontWeight: 600, mb: 0.5 }}>{qna.title}</Typography>
                  <Typography id={`qna-item-content-${qna.qnaId}`} variant="body2" sx={{ color: colors.textSecondary, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis' }}>{qna.content}</Typography>
                  <Typography id={`qna-item-writer-${qna.qnaId}`} variant="caption" sx={{ color: colors.textSecondary, opacity: 0.7, mt: 0.5, display: 'block' }}>작성자: {maskAuthorName(qna.writerName)}</Typography>
                </ListItemCard>
              ))}
            </Stack>
          )}
        </ListScaffold>
        <CommonToast open={!!toast?.open} message={toast?.message || ''} severity={toast?.severity} onClose={() => setToast(null)} />
      </Box>
    </Box>
  );
} 