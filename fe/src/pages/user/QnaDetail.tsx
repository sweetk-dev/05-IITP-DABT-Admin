import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserQnaDetail } from '../../api';
import { maskName } from '../../components/user/QnaPosts';
import { Icon, LoadState, Tag, dotDate } from '../../components/user/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useQnaTypes } from '../../hooks/useQnaTypes';
import { ROUTES } from '../../routes';
import { SITE_TITLE } from '../../utils/documentTitle';

export default function QnaDetail() {
  const { qnaId } = useParams();
  const { typeName } = useQnaTypes();
  const viewedKey = `qna_viewed_${Number(qnaId)}`;
  const { data, loading, error, reload } = useAsyncData(
    () => getUserQnaDetail(Number(qnaId), { skipHit: sessionStorage.getItem(viewedKey) === '1' }),
    [qnaId]
  );
  const qna = data?.qna;
  const locked = qna?.secretYn === 'Y' && !qna.isMine;

  useEffect(() => {
    if (!qna || locked) return;
    document.title = `${qna.title} | ${SITE_TITLE}`;
    // 같은 세션에서는 조회수를 한 번만 올린다. 본인 글은 서버가 올리지 않는다.
    if (!qna.isMine) sessionStorage.setItem(viewedKey, '1');
  }, [qna, locked, viewedKey]);

  return (
    <div className="dc-wrap dc-narrow dc-article">
      <nav className="dc-crumb" aria-label="현재 위치"><Link to={ROUTES.PUBLIC.QNA}>문의 게시판</Link></nav>
      {qna && !locked ? (
        <article>
          <h1>{qna.title}</h1>
          <div className="dc-meta">
            {qna.answeredYn === 'Y' ? <Tag tone="green">답변 완료</Tag> : <Tag tone="yellow">답변 대기</Tag>}
            {qna.secretYn === 'Y' && <><Icon name="lock" size={16} /><span>비공개</span></>}
            <span>{typeName(qna.qnaType)}</span>
            <span>{maskName(qna.writerName)}</span>
            <span>{dotDate(qna.createdAt)}</span>
          </div>
          <div className="dc-body-text">{qna.content}</div>
          {qna.answeredYn === 'Y' && qna.answerContent ? (
            <section className="dc-answer">
              <h2>답변</h2>
              <div className="dc-body-text">{qna.answerContent}</div>
              {qna.answeredAt && <p className="dc-small">{dotDate(qna.answeredAt)}</p>}
            </section>
          ) : (
            <p className="dc-sub" style={{ paddingBottom: 32 }}>아직 답변이 없습니다. 답변이 등록되면 이 화면에 표시됩니다.</p>
          )}
        </article>
      ) : (
        <LoadState loading={loading} error={locked ? '비공개 문의는 작성자만 볼 수 있습니다.' : error} empty="문의를 찾을 수 없습니다." onRetry={locked ? undefined : reload} />
      )}
      <Link className="dc-btn md" to={ROUTES.PUBLIC.QNA}>목록으로</Link>
    </div>
  );
}
