import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// 환경 변수 로드 (가장 먼저 실행)
dotenv.config();

import { API_URLS } from '@iitp-dabt/common';
import authRouter from './routes/authRouter';
import adminRouter from './routes/adminRouter';
import userRouter from './routes/userRouter';
import commonRouter from './routes/commonRouter';
import commonCodeRouter from './routes/commonCodeRoutes';
import { accessLogMiddleware } from './middleware/accessLogMiddleware';
import { appLogger } from './utils/logger';
import sequelize from './models';

const app = express();

// 응답 머리 기본값 — 서버 종류를 알리지 않고, 응답이 다른 형식으로 해석되거나 다른 사이트 틀 안에 실리지 않게 한다.
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// CORS 설정 - localhost는 무조건 허용
const corsOrigins = [
  'http://localhost:5173',  // Vite dev server (기본)
  'http://localhost:3000',  // React dev server
  'http://localhost:4173',  // Vite preview
  'http://127.0.0.1:5173',  // Vite dev server (IP)
  'http://127.0.0.1:3000',  // React dev server (IP)
  'http://127.0.0.1:4173'   // Vite preview (IP)
];

// 환경 변수에서 추가 CORS origins가 있으면 병합
if (process.env.CORS_ORIGINS) {
  const envOrigins = process.env.CORS_ORIGINS.split(',').map(origin => origin.trim());
  corsOrigins.push(...envOrigins);
}

app.use(cors({ origin: corsOrigins, credentials: true, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'] }));

// 미들웨어 설정
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 자동화된 Access Log 미들웨어 (Morgan 대신 사용)
app.use(accessLogMiddleware);

// 라우터 설정 - API_URLS BASE 경로 사용
app.use(API_URLS.AUTH.BASE, authRouter);      // '/api/auth'
app.use(API_URLS.USER.BASE, userRouter);      // '/api/user'
app.use(API_URLS.ADMIN.BASE, adminRouter);    // '/api/admin'
app.use(API_URLS.COMMON.BASE, commonRouter);  // '/api/common'
app.use(API_URLS.COMMON_CODE.BASE, commonCodeRouter);

// 서버 시작 전 데이터베이스 연결 확인
async function startServer() {
  try {
    // 데이터베이스 연결 테스트
    await sequelize.authenticate();
    appLogger.info('Database connection established successfully');
    
    // 선택적 스키마 동기화 (개발 편의용)
    if (process.env.DB_AUTO_SYNC === 'true') {
      const alter = process.env.DB_SYNC_ALTER === 'true';
      appLogger.warn(`[Sequelize] Auto sync enabled (alter=${alter}). This is intended for development only.`);
      await sequelize.sync({ alter });
      appLogger.info('[Sequelize] Models synchronized with the database');
    }
    
    // 서버 시작
    app.listen(30000, () => appLogger.info('Server started'));
    
  } catch (error) {
    appLogger.error('Database connection failed:', error);
    process.exit(1);
  }
}

startServer();

export default app;
