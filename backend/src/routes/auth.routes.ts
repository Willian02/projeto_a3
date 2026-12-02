import { Router } from "express";
import * as authController from '../controllers/auth.controller';
import { authMiddleware } from "../middlewares/auth.middleware";

const router = Router();

router.get('/me', authMiddleware, authController.getMe);

export default router;