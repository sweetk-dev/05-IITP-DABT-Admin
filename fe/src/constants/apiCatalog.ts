/** API 문서 화면의 묶음과 이름. 명세의 경로 앞부분으로 어느 묶음인지 정한다. */
export interface ApiCategory {
  slug: string;
  name: string;
  desc: string;
  /** '/api/v1' 뒤의 경로 앞부분. 여러 묶음에 맞으면 더 긴 쪽을 쓴다. */
  prefixes: string[];
}

export interface ApiGroup {
  name: string;
  desc: string;
  items: ApiCategory[];
}

export const API_GROUPS: ApiGroup[] = [
  {
    name: '이동·편의시설',
    desc: '시설 위치와 이용 조건을 찾습니다.',
    items: [
      { slug: 'public-toilet', name: '공중화장실', desc: '장애인 변기 수, 개방 시간, 비상벨', prefixes: ['/poi/public-toilet'] },
      { slug: 'subway-elevator', name: '지하철 엘리베이터', desc: '역 출입구 엘리베이터 위치', prefixes: ['/poi/elevator'] },
      { slug: 'rail-station', name: '철도 역사 편의설비', desc: '승강장, 휠체어 리프트, 역 화장실', prefixes: ['/transit/rail'] },
      { slug: 'bus', name: '경기 버스', desc: '노선과 정류소, 경유 정보', prefixes: ['/transit/bus'] },
      { slug: 'support-point', name: '충전·수리 지원 거점', desc: '전동보장구 충전과 수리', prefixes: ['/poi/emergency-support'] },
      { slug: 'building', name: '건물 편의시설', desc: '건물별 장애인 편의시설', prefixes: ['/poi/building-accessibility'] },
      { slug: 'welfare-facility', name: '장애인복지시설', desc: '시설 검색과 상세 정보', prefixes: ['/poi/welfare-facility'] },
      { slug: 'culture-sports', name: '문화·체육 시설', desc: '장애인이 이용하는 문화·체육 시설', prefixes: ['/poi/culture-sports'] },
      { slug: 'barrier-free-tour', name: '무장애 관광지', desc: '관광지별 편의시설', prefixes: ['/poi/barrier-free'] },
      { slug: 'tour', name: '관광 정보', desc: '분류와 위치로 찾는 관광지', prefixes: ['/poi'] },
    ],
  },
  {
    name: '고용',
    desc: '사업장과 일자리, 의무고용 현황입니다.',
    items: [
      { slug: 'obligation', name: '의무고용 현황', desc: '기관, 산업, 장애유형별 고용', prefixes: ['/emp/obligation', '/emp/emp'] },
      { slug: 'job', name: '구인·구직', desc: '구인 정보와 지역별 구직자 수', prefixes: ['/emp/job'] },
      { slug: 'workplace', name: '사업장', desc: '표준사업장과 연계고용 사업장', prefixes: ['/emp/workplace'] },
      { slug: 'training', name: '교육·지원기관', desc: '직업교육, 창업 강좌, 지원기관', prefixes: ['/emp/edu', '/emp/dev', '/emp/center'] },
    ],
  },
  {
    name: '자립 통계',
    desc: '연도별 통계와 가장 최근 값을 받습니다.',
    items: [
      { slug: 'housing', name: '주거', desc: '등록장애인 수, 일상생활 지원', prefixes: ['/basic/housing'] },
      { slug: 'health', name: '건강', desc: '의료 이용, 생활체육, 진료비', prefixes: ['/basic/health'] },
      { slug: 'employment', name: '고용 통계', desc: '공공기관과 민간기업 고용', prefixes: ['/basic/emp'] },
      { slug: 'social', name: '사회망', desc: '사회 참여, 만남 빈도', prefixes: ['/basic/social'] },
      { slug: 'education', name: '진로 교육', desc: '진로·직업교육 실시와 운영', prefixes: ['/basic/edu'] },
      { slug: 'assistive-device', name: '보조기기', desc: '사용 여부와 필요 여부', prefixes: ['/basic/aid'] },
      { slug: 'emotion', name: '정서', desc: '정서 자립 현황', prefixes: ['/basic/emotion'] },
      { slug: 'facility', name: '편의시설 이용', desc: '사회복지시설 이용 현황', prefixes: ['/basic/facility'] },
    ],
  },
];

export const ETC_CATEGORY: ApiCategory = { slug: 'etc', name: '기타', desc: '그 밖의 API', prefixes: [] };

export const API_ERRORS = [
  { code: '400', cause: '요청 변수가 빠졌거나 형식이 다릅니다.', fix: '필수 변수와 값의 형식을 확인하세요.' },
  { code: '403', cause: '인증키가 없거나 쓸 수 없는 키입니다.', fix: 'X-API-KEY 헤더와 키의 승인 상태, 이용 기간을 확인하세요.' },
  { code: '404', cause: '주소가 다르거나 찾는 자료가 없습니다.', fix: '요청 주소와 ID를 확인하세요.' },
  { code: '500', cause: '서버에서 처리하지 못했습니다.', fix: '잠시 뒤 다시 요청하고, 계속되면 문의해 주세요.' },
];
