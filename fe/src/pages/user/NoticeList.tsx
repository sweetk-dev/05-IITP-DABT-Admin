import { Link, useSearchParams } from 'react-router-dom';
import { getUserNoticeList } from '../../api';
import SupportFrame from '../../components/user/SupportFrame';
import { LoadState, Pager, Tag, dotDate } from '../../components/user/ui';
import { NOTICE_TYPE } from '../../constants/noticeType';
import { useAsyncData } from '../../hooks/useAsyncData';
import { ROUTES } from '../../routes';

const PAGE_SIZE = 10;

export default function NoticeList() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const { data, loading, error, reload } = useAsyncData(() => getUserNoticeList({ page, limit: PAGE_SIZE }), [page]);
  const items = data?.items ?? [];

  return (
    <SupportFrame>
      {items.length > 0 ? (
        <>
          <ul className="dc-posts">
            {items.map((item) => (
              <li key={item.noticeId}>
                <Link to={`${ROUTES.PUBLIC.NOTICE}/${item.noticeId}`}>
                  <span className="tags">
                    <Tag tone={NOTICE_TYPE[item.noticeType]?.tone}>{NOTICE_TYPE[item.noticeType]?.label ?? '기타'}</Tag>
                    {item.pinnedYn === 'Y' && <Tag tone="blue">고정</Tag>}
                  </span>
                  <span className="t">{item.title}</span>
                  <span className="dc-small">{dotDate(item.postedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Pager page={page} total={data?.totalPages ?? 1} onChange={(next) => setParams({ page: String(next) })} />
        </>
      ) : (
        <LoadState loading={loading} error={error} empty="등록된 공지가 없습니다." onRetry={reload} />
      )}
    </SupportFrame>
  );
}
