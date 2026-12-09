import { Router } from 'express';
import { adminLogin, adminLogout, adminRefresh } from '../controllers/admin/adminAuthController';
import { userLogin, userLogout, userRefreshToken } from '../controllers/user/userAuthController';
import { routerMiddleware } from '../middleware';
import { loginRateLimit } from '../middleware/loginRateLimit';
import { API_URLS } from '@iitp-dabt/common';

const router = Router();

// 관리자 인증
router.post(API_URLS.AUTH.ADMIN.LOGIN, ...routerMiddleware.dataOnly, loginRateLimit('loginId'), adminLogin);
router.post(API_URLS.AUTH.ADMIN.LOGOUT, ...routerMiddleware.admin, adminLogout);
router.post(API_URLS.AUTH.ADMIN.REFRESH, ...routerMiddleware.dataOnly, adminRefresh);

// 사용자 인증
router.post(API_URLS.AUTH.USER.LOGIN, ...routerMiddleware.dataOnly, loginRateLimit('email'), userLogin);
router.post(API_URLS.AUTH.USER.LOGOUT, ...routerMiddleware.user, userLogout);
router.post(API_URLS.AUTH.USER.REFRESH, ...routerMiddleware.dataOnly, userRefreshToken);

export default router; 