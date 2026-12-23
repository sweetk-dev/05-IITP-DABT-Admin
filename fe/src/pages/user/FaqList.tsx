import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { COMMON_CODE_GROUPS } from '@iitp-dabt/common';
import { getCommonCodesByGroupId, getUserFaqDetail, getUserFaqList } from '../../api';
import SupportFrame from '../../components/user/SupportFrame';
import { Icon, LoadState, Segment } from '../../components/user/ui';
import { useAsyncData } from '../../hooks/useAsyncData';

const ALL = 'ALL';
// 목록 API가 유형과 검색어를 거르지 않으므로 한 번에 받아 화면에서 거른다.
const FETCH_SIZE = 500;

/** 같은 세션에서 처음 펼칠 때만 조회수를 올린다. */
function countView(faqId: number) {
  const key = `faq_viewed_${faqId}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  void getUserFaqDetail(faqId);
}

export default function FaqList() {
  const [params, setParams] = useSearchParams();
  const [type, setType] = useState(ALL);
  const [keyword, setKeyword] = useState('');
  const openId = Number(params.get('faqId')) || 0;
  const { data, loading, error, reload } = useAsyncData(() => getUserFaqList({ page: 1, limit: FETCH_SIZE }));
  const codes = useAsyncData(() => getCommonCodesByGroupId(COMMON_CODE_GROUPS.FAQ_TYPE));
  const types = codes.data?.codes ?? [];
  const typeName = (id: string) => types.find((code) => code.codeId === id)?.codeNm ?? '';

  const items = data?.items ?? [];
  const word = keyword.trim().toLowerCase();
  const shown = items.filter((item) => (type === ALL || item.faqType === type) && (!word || `${item.question} ${item.answer}`.toLowerCase().includes(word)));
  const usedTypes = types.filter((code) => items.some((item) => item.faqType === code.codeId));

  const toggle = useCallback(
    (faqId: number) => {
      const next = faqId === openId ? 0 : faqId;
      if (next) countView(next);
      setParams(next ? { faqId: String(next) } : {}, { replace: true, preventScrollReset: true });
    },
    [openId, setParams]
  );

  // 주소로 바로 들어온 질문은 보이는 위치로 옮긴다.
  useEffect(() => {
    if (!data || !openId) return;
    countView(openId);
    document.getElementById(`faq-${openId}`)?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return (
    <SupportFrame>
      <div className="dc-find big" style={{ marginTop: 28 }}>
        <Icon name="search" />
        <input type="search" aria-label="질문과 답변 검색" placeholder="궁금한 내용을 검색하세요" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      </div>
      {usedTypes.length > 0 && (
        <div style={{ margin: '16px 0' }}>
          <Segment label="질문 유형" items={[{ value: ALL, label: '전체' }, ...usedTypes.map((code) => ({ value: code.codeId, label: code.codeNm }))]} value={type} onChange={setType} />
        </div>
      )}
      <p className="dc-hide" role="status">{data ? `질문 ${shown.length}개` : ''}</p>
      {shown.map((item) => {
        const open = item.faqId === openId;
        return (
          <div className="dc-faq" key={item.faqId} id={`faq-${item.faqId}`}>
            <h2 style={{ font: 'inherit', letterSpacing: 0 }}>
              <button type="button" aria-expanded={open} onClick={() => toggle(item.faqId)}>
                <span>{typeName(item.faqType)}</span>
                <span style={{ fontSize: 17, fontWeight: 600 }}>{item.question}</span>
                <Icon name="down" />
              </button>
            </h2>
            {open && <p className="a">{item.answer}</p>}
          </div>
        );
      })}
      {shown.length === 0 && (
        <LoadState loading={loading} error={error} empty={items.length ? '검색 결과가 없습니다. 다른 낱말로 찾거나 문의를 남겨 주세요.' : '등록된 질문이 없습니다.'} onRetry={reload} />
      )}
    </SupportFrame>
  );
}
