import { RequestHandler } from "express";
import { AppError } from "../utils/apperror";
import * as firebaseService from "../services/firebase.service";
import * as userService from "../services/user.service";

export const authMiddleware: RequestHandler = async (req, res, next) => {
    const notAuthorizedError = new AppError('Não autorizado', 401);

    const authHeader = req.headers.authorization;
    if (!authHeader) return next(notAuthorizedError);

    const [scheme, token] = authHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
        return next(notAuthorizedError);
    }

    try {
        const firebaseUser = await firebaseService.verifyToken(token);
        const user = await userService.findOrCreateFirebaseUser(firebaseUser);

        if (!user) return next(notAuthorizedError);

        req.user = user;
        next();
    } catch (error) {
        return next(error instanceof AppError ? error : notAuthorizedError);
    }
};