import { Link } from 'react-router-dom';
import type { UserQnaListItem } from '@iitp-dabt/common';
import { ROUTES } from '../../routes';
import { Icon, Tag, dotDate } from './ui';

/** 가운데 글자를 가린다. 두 글자 이하는 그대로 둔다. */
export const maskName = (name?: string) => (!name ? '' : name.length <= 2 ? name : `${name[0]}${'*'.repeat(name.length - 2)}${name.slice(-1)}`);

export default function QnaPosts({ items, typeName }: { items: UserQnaListItem[]; typeName: (id: string) => string }) {
  return (
    <ul className="dc-posts">
      {items.map((item) => {
        const locked = item.secretYn === 'Y' && !item.isMine;
        const body = (
          <>
            <span className="tags">{item.answeredYn === 'Y' ? <Tag tone="green">답변 완료</Tag> : <Tag tone="yellow">답변 대기</Tag>}</span>
            <span>
              <span className={`t ${locked ? 'dc-sub' : ''}`}>{item.secretYn === 'Y' && <Icon name="lock" size={16} />}{locked ? '비공개 문의입니다.' : item.title}</span>
              <span className="dc-small">{typeName(item.qnaType)}</span>
            </span>
            <span className="dc-small">{[maskName(item.writerName), dotDate(item.createdAt)].filter(Boolean).join(' · ')}</span>
          </>
        );
        return <li key={item.qnaId}>{locked ? <div>{body}</div> : <Link to={`${ROUTES.PUBLIC.QNA}/${item.qnaId}`}>{body}</Link>}</li>;
      })}
    </ul>
  );
}
