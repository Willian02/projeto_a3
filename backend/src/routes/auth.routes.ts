import { Router } from "express";
import * as authController from '../controllers/auth.controller';
import { authMiddleware } from "../middlewares/auth.middleware";

const router = Router();
//http://localhost:3001/api/auth/me
router.get('/me', authMiddleware, authController.getMe);

export default router;