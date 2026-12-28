import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CopyButton, ErrorTable, RequestExample, ResponseExample, Tag } from '../../components/user/ui';
import { API_ERRORS } from '../../constants/apiCatalog';
import { OPEN_API_SERVER_URL } from '../../config';
import { ROUTES } from '../../routes';
import { isUserAuthenticated } from '../../store/auth';
import { toCurl, toFetch, type ApiOperation } from '../../utils/openApiSpec';

const param = (name: string, example: string) => ({ name, example, required: true, inPath: false, desc: '' });
const EXAMPLE: ApiOperation = {
  id: '',
  method: 'GET',
  path: '/api/v1/poi/public-toilet/search/location/paging',
  title: '',
  desc: '',
  params: [param('latitude', '37.5556'), param('longitude', '126.9706'), param('radius', '1000'), param('page', '0'), param('size', '20')],
  example: null,
  fields: [],
};
const RESPONSE = {
  success: true,
  status: '200',
  data: { total: 1, content: [{ toilet_name: '서울역 공중화장실', open_time: '24시간', distance: 102 }] },
};

const TOC = [
  ['join', '회원가입'],
  ['apply', '인증키 신청'],
  ['state', '승인 확인'],
  ['first', '첫 요청 보내기'],
  ['fail', '요청이 안 될 때'],
];

function Step({ no, title, desc, children }: { no: number; title: string; desc: string; children: ReactNode }) {
  return (
    <section>
      <span className="num" aria-hidden="true">{no}</span>
      <div>
        <h2 id={TOC[no - 1][0]}>{title}</h2>
        <p>{desc}</p>
        {children}
      </div>
    </section>
  );
}

export default function GetStarted() {
  const loggedIn = isUserAuthenticated();
  return (
    <div className="dc-wrap dc-with-toc">
      <div>
        <h1>시작하기</h1>
        <p className="dc-lead">가입부터 첫 응답까지 네 단계입니다.</p>
        <div className="dc-guide">
          <Step no={1} title="회원가입" desc="이메일로 가입하고 로그인합니다. 이미 계정이 있으면 바로 다음 단계로 넘어가세요.">
            {!loggedIn && (
              <div className="dc-row" style={{ marginTop: 24 }}>
                <Link className="dc-btn md pri" to={ROUTES.PUBLIC.REGISTER}>회원가입</Link>
                <Link className="dc-btn md" to={ROUTES.PUBLIC.LOGIN}>로그인</Link>
              </div>
            )}
          </Step>
          <Step no={2} title="인증키 신청" desc="로그인한 뒤 인증키 화면에서 세 가지를 적어 신청합니다.">
            <dl className="dc-dl">
              <div><dt>API 이름</dt><dd>어디에 쓸 키인지 알아볼 수 있는 이름. 40자까지</dd></div>
              <div><dt>사용 목적</dt><dd>만들려는 서비스와 예상 호출 횟수. 200자까지</dd></div>
              <div><dt>이용 기간</dt><dd>90일, 1년 또는 원하는 날짜</dd></div>
            </dl>
            <div className="dc-row" style={{ marginTop: 24 }}>
              <Link className="dc-btn md pri" to={ROUTES.USER.OPEN_API_MANAGEMENT}>인증키 신청하기</Link>
            </div>
          </Step>
          <Step no={3} title="승인 확인" desc="담당자가 사용 목적을 검토합니다. 승인되면 인증키 화면의 목록에 키가 나타납니다.">
            <dl className="dc-dl">
              <div><dt><Tag tone="green">사용 중</Tag></dt><dd>승인된 키입니다. 바로 요청에 넣어 쓸 수 있습니다.</dd></div>
              <div><dt><Tag>만료</Tag></dt><dd>이용 기간이 끝났습니다. 인증키 화면에서 기간을 늘리면 다시 쓸 수 있습니다.</dd></div>
            </dl>
          </Step>
          <Step no={4} title="첫 요청 보내기" desc="승인된 키를 X-API-KEY 헤더에 넣어 보냅니다. 아래 예제는 서울역 1km 안의 공중화장실을 찾습니다.">
            <div className="dc-path" style={{ margin: '20px 0 16px' }}>
              <span className="dc-small">서버 주소</span>
              <code>{OPEN_API_SERVER_URL}</code>
              <CopyButton className="dc-btn sm" text={OPEN_API_SERVER_URL} idle="주소 복사" />
            </div>
            <RequestExample curl={toCurl(EXAMPLE)} js={toFetch(EXAMPLE)} />
            <div style={{ height: 16 }} />
            <ResponseExample value={RESPONSE} title="이렇게 오면 성공입니다" copy={false} />
          </Step>
          <section className="plain">
            <h2 id="fail" style={{ marginBottom: 16 }}>요청이 안 될 때</h2>
            <ErrorTable rows={API_ERRORS} />
            <p style={{ marginTop: 20 }}>
              그래도 안 되면 <Link className="dc-link" to={ROUTES.USER.QNA_CREATE}>문의하기</Link>에 요청 주소와 오류 코드를 남겨 주세요. 인증키는 적지 마세요.
            </p>
          </section>
        </div>
      </div>
      <nav className="dc-toc" aria-label="이 문서의 목차">
        <strong>이 문서의 목차</strong>
        {TOC.map(([id, title]) => <Link key={id} to={`#${id}`}>{title}</Link>)}
      </nav>
    </div>
  );
}
