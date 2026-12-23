import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserQnaList } from '../../api';
import QnaPosts from '../../components/user/QnaPosts';
import { LoadState, Pager } from '../../components/user/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useQnaTypes } from '../../hooks/useQnaTypes';
import { ROUTES } from '../../routes';

const PAGE_SIZE = 10;

export function QnaHistory() {
  const [page, setPage] = useState(1);
  const { typeName } = useQnaTypes();
  const { data, loading, error, reload } = useAsyncData(() => getUserQnaList({ page, limit: PAGE_SIZE, mineOnly: true }), [page]);
  const items = data?.items ?? [];
  return (
    <div className="dc-wrap">
      <div className="dc-head">
        <div><h1>내 문의</h1><p>남긴 문의와 답변을 확인합니다.</p></div>
        <Link className="dc-btn pri" to={ROUTES.USER.QNA_CREATE}>문의하기</Link>
      </div>
      <div style={{ marginTop: 40, borderTop: '1px solid var(--line)' }}>
        {items.length > 0 ? (
          <><QnaPosts items={items} typeName={typeName} /><Pager page={page} total={data?.totalPages ?? 1} onChange={setPage} /></>
        ) : (
          <LoadState loading={loading} error={error} empty="남긴 문의가 없습니다." onRetry={reload} />
        )}
      </div>
    </div>
  );
}
