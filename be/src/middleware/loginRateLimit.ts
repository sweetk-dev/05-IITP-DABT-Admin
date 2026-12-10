import { isIP } from 'net';
import { Request, Response, NextFunction } from 'express';
import { ErrorCode } from '@iitp-dabt/common';
import { appLogger } from '../utils/logger';

/**
 * 로그인 시도 횟수 제한.
 *
 * 로그인 경로는 인증 없이 열려 있어 비밀번호를 계속 바꿔 넣어 보는 시도를 막을 장치가 필요하다.
 * 같은 주소에서 같은 계정으로 WINDOW_MS 안에 ACCOUNT_LIMIT 번, 같은 주소 전체로 IP_LIMIT 번
 * 실패하면 429 로 거부한다. 접속 주소를 가려낼 수 없는 요청(앞단 대역 안에서 온 요청)은 주소 전체 제한을
 * 적용하지 않고 계정별로만 센다 — 모든 요청이 한 주소로 묶여 함께 막히지 않게. 실패만 센다 — 한 사무실(같은 주소)에서 여러 사람이 정상 로그인해도 막히지 않는다.
 * 로그인에 성공하면 그 계정의 횟수는 지운다.
 * 횟수는 프로세스 메모리에 둔다(서버 한 대 구성 기준). 재시작하면 초기화된다.
 */
const WINDOW_MS = 5 * 60 * 1000;
const ACCOUNT_LIMIT = 8;
const IP_LIMIT = 30;
const MAX_KEYS = 5000;

const attempts = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  const list = (attempts.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length) attempts.set(key, list);
  else attempts.delete(key);
  return list;
}

function record(key: string, now: number): void {
  const list = attempts.get(key) || [];
  list.push(now);
  attempts.set(key, list);
  if (attempts.size > MAX_KEYS) {
    // 주소를 바꿔 가며 두드려도 표가 끝없이 커지지 않게 오래된 절반을 버린다
    const keys = [...attempts.entries()].sort((a, b) => a[1][a[1].length - 1] - b[1][b[1].length - 1]);
    keys.slice(0, MAX_KEYS / 2).forEach(([k]) => attempts.delete(k));
  }
}

function normalizeAddress(value: string): string {
  const v = value.trim().replace(/^\[|\]$/g, '');
  return v.toLowerCase().startsWith('::ffff:') && isIP(v.slice(7)) === 4 ? v.slice(7) : v;
}

/** 앞단(프록시)이 쓰는 대역인지 — 사설·루프백·링크 로컬. */
function isProxyAddress(addr: string): boolean {
  if (isIP(addr) === 4) {
    const [a, b] = addr.split('.').map(Number);
    return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
  }
  const v = addr.toLowerCase();
  return v === '::1' || /^f[cd]/.test(v) || /^fe[89ab]/.test(v);
}

/**
 * 접속 주소. 가려낼 수 없으면 빈 문자열.
 *
 * X-Forwarded-For 는 앞단마다 자기가 본 주소를 뒤에 덧붙인다. 앞단이 여러 겹이면 마지막 값은 바로 앞
 * 프록시의 주소라 모든 요청이 같은 값이 되고, 첫 값은 요청을 보내는 쪽이 마음대로 넣을 수 있다.
 * 그래서 연결 주소부터 거꾸로 훑어 앞단 대역이 아닌 첫 주소를 쓴다. 형식이 틀린 값이 나오면 그 앞쪽은 믿지 않는다.
 */
export function clientAddress(req: Request): string {
  const peer = normalizeAddress(String(req.socket?.remoteAddress || ''));
  if (isIP(peer) && !isProxyAddress(peer)) return peer;
  const chain = String(req.headers['x-forwarded-for'] || '').slice(0, 512).split(',').map(normalizeAddress).filter(Boolean);
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    if (!isIP(chain[i])) return '';
    if (!isProxyAddress(chain[i])) return chain[i];
  }
  return '';
}

/**
 * @param idField 로그인 요청 본문에서 계정을 담는 항목 이름. 컨트롤러가 읽는 항목과 같아야 한다 —
 *                다른 항목을 함께 보면 그 값을 바꿔 가며 계정별 제한을 피할 수 있다.
 */
export function loginRateLimit(idField: 'loginId' | 'email') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const ip = clientAddress(req);
    const account = String((req.body && req.body[idField]) || '').trim().toLowerCase().slice(0, 120);
    const ipKey = ip ? `ip:${ip}` : '';
    const accountKey = `acct:${idField}:${ip}:${account}`;

    if ((ipKey && recent(ipKey, now).length >= IP_LIMIT) || recent(accountKey, now).length >= ACCOUNT_LIMIT) {
      appLogger.warn('Login attempts exceeded the limit', { ip, path: req.path });
      res.setHeader('Retry-After', String(Math.ceil(WINDOW_MS / 1000)));
      res.status(429).json({
        success: false,
        errorCode: ErrorCode.LOGIN_FAILED,
        errorMessage: '로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.'
      });
      return;
    }

    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        attempts.delete(accountKey);
      } else {
        if (ipKey) record(ipKey, Date.now());
        record(accountKey, Date.now());
      }
    });
    next();
  };
}

/** 테스트용 — 누적 횟수를 비운다. */
export function resetLoginRateLimit(): void {
  attempts.clear();
}
