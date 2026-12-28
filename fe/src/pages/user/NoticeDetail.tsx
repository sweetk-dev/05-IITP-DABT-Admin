import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserNoticeDetail } from '../../api';
import { LoadState, Tag, dotDate } from '../../components/user/ui';
import { NOTICE_TYPE } from '../../constants/noticeType';
import { useAsyncData } from '../../hooks/useAsyncData';
import { ROUTES } from '../../routes';
import { SITE_TITLE } from '../../utils/documentTitle';

export default function NoticeDetail() {
  const { noticeId } = useParams();
  const { data, loading, error, reload } = useAsyncData(() => getUserNoticeDetail(Number(noticeId)), [noticeId]);
  const notice = data?.notice;

  useEffect(() => {
    if (notice) document.title = `${notice.title} | ${SITE_TITLE}`;
  }, [notice]);

  return (
    <div className="dc-wrap dc-narrow dc-article">
      <nav className="dc-crumb" aria-label="현재 위치"><Link to={ROUTES.PUBLIC.NOTICE}>공지사항</Link></nav>
      {notice ? (
        <article>
          <h1>{notice.title}</h1>
          <div className="dc-meta">
            <Tag tone={NOTICE_TYPE[notice.noticeType]?.tone}>{NOTICE_TYPE[notice.noticeType]?.label ?? '기타'}</Tag>
            <span>{dotDate(notice.postedAt)}</span>
          </div>
          <div className="dc-body-text">{notice.content}</div>
        </article>
      ) : (
        <LoadState loading={loading} error={error} empty="공지를 찾을 수 없습니다." onRetry={reload} />
      )}
      <Link className="dc-btn md" to={ROUTES.PUBLIC.NOTICE}>목록으로</Link>
    </div>
  );
}
