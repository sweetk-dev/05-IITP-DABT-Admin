import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getHomeNoticeList } from '../../api';
import { Icon, Json, PathText, dotDate } from '../../components/user/ui';
import { API_GROUPS } from '../../constants/apiCatalog';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useOpenApiSpec } from '../../hooks/useOpenApiSpec';
import { ROUTES } from '../../routes';

const EXAMPLES = [
  {
    name: '공중화장실',
    path: '/api/v1/poi/public-toilet/search/location/paging',
    body: { toilet_name: '서울역 공중화장실', addr_road: '서울특별시 용산구 한강대로 405', m_dis_toilet_count: 1, f_dis_toilet_count: 1, open_time: '24시간', emg_bell_yn: 'Y', distance: 102 },
  },
  {
    name: '엘리베이터',
    path: '/api/v1/poi/elevator/subway/search/location/paging',
    body: { station_name: '혜화', sigungu_name: '종로구', node_type_name: '지하철 출입구', latitude: 37.57460779, longitude: 126.9572029, base_dt: '20231201', distance: 100 },
  },
  {
    name: '고용의무 현황',
    path: '/api/v1/emp/obligation/status',
    body: { orgName: '중앙행정기관', workplaceCount: 54, workerCount: 207070, disabledCount: 7338, empRate: 3.54, srcBaseDt: '2025-12-31' },
  },
];

/** 홈의 API 찾기. 문서 화면의 검색으로 넘긴다. */
function FindApi() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    navigate(q ? `${ROUTES.PUBLIC.DOCS}?q=${encodeURIComponent(q)}` : ROUTES.PUBLIC.DOCS);
  };
  return (
    <form role="search" aria-label="API 목록" className="dc-find big" onSubmit={submit}>
      <Icon name="search" />
      <input type="search" aria-label="API 검색" placeholder="예: 엘리베이터" value={value} onChange={(e) => setValue(e.target.value)} />
    </form>
  );
}

function ServerStatus() {
  const { status, checkedAt } = useOpenApiSpec();
  const time = checkedAt ? `${dotDate(checkedAt.toISOString())} ${checkedAt.toTimeString().slice(0, 5)} 확인` : '';
  const text = { loading: '확인하는 중', ready: '정상 응답', error: '응답을 확인하지 못했습니다' }[status];
  return (
    <div className={`dc-status ${status === 'ready' ? 'ok' : status === 'error' ? 'bad' : ''}`} role="status">
      <strong>
        {status !== 'loading' && (
          <svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28">
            <circle cx="14" cy="14" r="14" fill={status === 'ready' ? '#0f8a56' : '#b3323a'} />
            <path d={status === 'ready' ? 'M8.5 14.5l3.8 3.8 7.4-8' : 'M14 7.5v8M14 20v.2'} fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {text}
      </strong>
      {status === 'error' && <p>잠시 뒤 다시 확인해 주세요. 계속되면 문의를 남겨 주세요.</p>}
      {time && <p>{time}</p>}
    </div>
  );
}

export default function Home() {
  const [example, setExample] = useState(EXAMPLES[0]);
  const notices = useAsyncData(() => getHomeNoticeList());
  const { spec } = useOpenApiSpec();
  const countOf = (slug: string) => spec?.sections.find((section) => section.slug === slug)?.operations.length ?? 0;
  const total = spec?.sections.reduce((sum, section) => sum + section.operations.length, 0) ?? 0;
  const noticeItems = notices.data?.notices?.slice(0, 4) ?? [];

  return (
    <>
      <section className="dc-hero">
        <div>
          <h1>장애인 자립 데이터를<br />API로 받아 쓰세요</h1>
          <p>편의시설 위치부터 고용 현황, 자립 통계까지 인증키 하나로 이용합니다.</p>
          <div className="dc-row">
            <Link className="dc-btn pri" to={ROUTES.USER.OPEN_API_MANAGEMENT}>인증키 신청</Link>
            <Link className="dc-btn" to={ROUTES.PUBLIC.DOCS}>API 문서 보기</Link>
          </div>
          <p className="dc-first">처음이면 <Link className="dc-link" to={ROUTES.PUBLIC.START}>가입부터 첫 요청까지 네 단계</Link>를 따라 해 보세요.</p>
        </div>
        <div className="dc-code">
          <div className="dc-code-bar">
            <div className="dc-code-tabs" role="group" aria-label="예시 API">
              {EXAMPLES.map((item) => (
                <button key={item.name} type="button" aria-pressed={item === example} onClick={() => setExample(item)}>{item.name}</button>
              ))}
            </div>
          </div>
          <div className="dc-req"><span className="k">GET</span> <PathText path={example.path} /></div>
          <pre tabIndex={0} role="region" aria-label={`${example.name} 응답 예시`}><Json value={example.body} /></pre>
        </div>
      </section>

      <section className="dc-sec">
        <div className="dc-index-h">
          <h2>API 목록{total > 0 && <span>{total}개</span>}</h2>
          <FindApi />
        </div>
        {API_GROUPS.map((group) => (
          <section className="dc-group" key={group.name}>
            <div><h3>{group.name}</h3><p>{group.desc}</p></div>
            <div className="dc-list2">
              {group.items.map((item) => (
                <Link key={item.slug} to={`${ROUTES.PUBLIC.DOCS}/${item.slug}`}>
                  <b>{item.name}{countOf(item.slug) > 0 && <small>{countOf(item.slug)}<span className="dc-hide">개</span></small>}</b>
                  <span>{item.desc}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </section>

      <div className="dc-sec dc-duo">
        <section>
          <h2>API 서버 상태</h2>
          <ServerStatus />
        </section>
        <section>
          <div className="dc-duo-h"><h2>공지사항</h2><Link to={ROUTES.PUBLIC.NOTICE} aria-label="공지사항 전체 보기">전체 보기</Link></div>
          <div className="dc-news">
            {noticeItems.map((item) => (
              <Link key={item.noticeId} to={`${ROUTES.PUBLIC.NOTICE}/${item.noticeId}`}>{item.title}<span>{dotDate(item.postedAt)}</span></Link>
            ))}
            {noticeItems.length === 0 && <p className="dc-sub">{notices.loading ? '불러오는 중입니다.' : notices.error || '등록된 공지가 없습니다.'}</p>}
          </div>
        </section>
      </div>
    </>
  );
}
