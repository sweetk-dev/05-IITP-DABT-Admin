import { Link } from 'react-router-dom';
import { API_GROUPS } from '../../constants/apiCatalog';
import { ROUTES } from '../../routes';

export default function OpenApiAbout() {
  return (
    <div className="dc-wrap dc-narrow">
      <h1>센터 소개</h1>
      <p className="dc-lead">공공·민간 데이터를 바탕으로 장애인의 자립 생활을 지원하는 서비스를 빠르게 만들 수 있도록 표준화된 OpenAPI를 제공합니다.</p>
      <section className="dc-block">
        <h2>제공하는 데이터</h2>
        <dl className="dc-dl">
          {API_GROUPS.map((group) => (
            <div key={group.name}><dt>{group.name}</dt><dd>{group.items.map((item) => item.name).join(', ')}</dd></div>
          ))}
        </dl>
      </section>
      <section className="dc-block">
        <h2>이용 방법</h2>
        <p className="dc-sub">회원가입을 하고 인증키를 신청하면 담당자가 검토한 뒤 승인합니다. 승인된 키를 요청 헤더에 넣어 API를 호출합니다.</p>
        <div className="dc-row" style={{ marginTop: 24 }}>
          <Link className="dc-btn md pri" to={ROUTES.PUBLIC.START}>시작하기</Link>
          <Link className="dc-btn md" to={ROUTES.PUBLIC.DOCS}>API 문서 보기</Link>
        </div>
      </section>
    </div>
  );
}
