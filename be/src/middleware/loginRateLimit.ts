import { Request, Response, NextFunction } from 'express';
import { ErrorCode } from '@iitp-dabt/common';
import { appLogger } from '../utils/logger';

/**
 * 로그인 시도 횟수 제한.
 *
 * 로그인 경로는 인증 없이 열려 있어 비밀번호를 계속 바꿔 넣어 보는 시도를 막을 장치가 필요하다.
 * 같은 주소에서 같은 계정으로 WINDOW_MS 안에 ACCOUNT_LIMIT 번, 같은 주소 전체로 IP_LIMIT 번
 * 실패하면 429 로 거부한다. 실패만 센다 — 한 사무실(같은 주소)에서 여러 사람이 정상 로그인해도 막히지 않는다.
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

/**
 * 접속 주소. X-Forwarded-For 는 앞단이 받은 값 뒤에 실제 접속 주소를 덧붙이므로 **마지막** 값을 쓴다 —
 * 첫 값은 요청을 보내는 쪽이 마음대로 넣을 수 있어, 첫 값을 쓰면 요청마다 주소를 바꿔 제한을 피할 수 있다.
 */
function clientAddress(req: Request): string {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((v) => v.trim()).filter(Boolean);
  const addr = xff.length ? xff[xff.length - 1] : String(req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown');
  return addr.slice(0, 64);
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
    const ipKey = `ip:${ip}`;
    const accountKey = `acct:${idField}:${ip}:${account}`;

    if (recent(ipKey, now).length >= IP_LIMIT || recent(accountKey, now).length >= ACCOUNT_LIMIT) {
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
        record(ipKey, Date.now());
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
