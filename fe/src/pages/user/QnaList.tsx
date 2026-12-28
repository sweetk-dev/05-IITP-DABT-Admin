import { useSearchParams } from 'react-router-dom';
import { getUserQnaList } from '../../api';
import QnaPosts from '../../components/user/QnaPosts';
import SupportFrame from '../../components/user/SupportFrame';
import { LoadState, Pager, Segment } from '../../components/user/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useQnaTypes } from '../../hooks/useQnaTypes';
import { isUserAuthenticated } from '../../store/auth';

const PAGE_SIZE = 10;
type Sort = 'createdAt-desc' | 'hit-desc';

export default function QnaList() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const sort: Sort = params.get('sort') === 'hit-desc' ? 'hit-desc' : 'createdAt-desc';
  const loggedIn = isUserAuthenticated();
  const mineOnly = loggedIn && params.get('mine') === '1';
  const { typeName } = useQnaTypes();
  const { data, loading, error, reload } = useAsyncData(
    () => getUserQnaList({ page, limit: PAGE_SIZE, sort, ...(mineOnly ? { mineOnly } : {}) }),
    [page, sort, mineOnly]
  );
  const items = data?.items ?? [];

  const update = (next: { page?: number; sort?: Sort; mine?: boolean }) => {
    const query = new URLSearchParams();
    if ((next.sort ?? sort) !== 'createdAt-desc') query.set('sort', next.sort ?? sort);
    if (next.mine ?? mineOnly) query.set('mine', '1');
    if (next.page && next.page > 1) query.set('page', String(next.page));
    setParams(query);
  };

  return (
    <SupportFrame>
      <div className="dc-filter">
        <Segment label="정렬" items={[{ value: 'createdAt-desc', label: '최신순' }, { value: 'hit-desc', label: '조회순' }]} value={sort} onChange={(value: Sort) => update({ sort: value })} />
        {loggedIn && <label className="dc-check"><input type="checkbox" checked={mineOnly} onChange={(e) => update({ mine: e.target.checked })} />내 문의만 보기</label>}
      </div>
      {items.length > 0 ? (
        <>
          <QnaPosts items={items} typeName={typeName} />
          <Pager page={page} total={data?.totalPages ?? 1} onChange={(next) => update({ page: next })} />
        </>
      ) : (
        <LoadState loading={loading} error={error} empty={mineOnly ? '남긴 문의가 없습니다.' : '등록된 문의가 없습니다.'} onRetry={reload} />
      )}
    </SupportFrame>
  );
}
