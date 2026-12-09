import { Request, Response, NextFunction } from 'express';
import { ErrorCode } from '@iitp-dabt/common';
import { appLogger } from '../utils/logger';
import { extractClientIP } from '../utils/commonUtils';

/**
 * 로그인 시도 횟수 제한.
 *
 * 로그인 경로는 인증 없이 열려 있어 비밀번호를 계속 바꿔 넣어 보는 시도를 막을 장치가 필요하다.
 * 같은 주소에서 같은 계정으로 WINDOW_MS 안에 ACCOUNT_LIMIT 번, 같은 주소 전체로 IP_LIMIT 번을
 * 넘으면 429 로 거부한다. 로그인에 성공하면 그 계정의 횟수는 지운다.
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

export function loginRateLimit(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  const ip = String(extractClientIP(req)).split(',')[0].trim() || 'unknown';
  const loginId = String((req.body && (req.body.loginId || req.body.email)) || '').trim().toLowerCase().slice(0, 120);
  const ipKey = `ip:${ip}`;
  const accountKey = `acct:${ip}:${loginId}`;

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

  record(ipKey, now);
  record(accountKey, now);
  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) attempts.delete(accountKey);
  });
  next();
}

/** 테스트용 — 누적 횟수를 비운다. */
export function resetLoginRateLimit(): void {
  attempts.clear();
}
