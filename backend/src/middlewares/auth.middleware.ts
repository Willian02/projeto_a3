import { RequestHandler } from "express";
import { AppError } from "../utils/apperror";
import { firebaseAuth } from "../config/firebase";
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
        const decodedToken = await firebaseAuth.verifyIdToken(token);

        if (!decodedToken.email) {
            return next(notAuthorizedError);
        }

        const name = decodedToken.name?.trim() || decodedToken.email.split('@')[0];

        const user = await userService.findOrCreateFirebaseUser({
            firebaseUid: decodedToken.uid,
            email: decodedToken.email,
            name,
        });

        if (!user) return next(notAuthorizedError);

        req.user = user;
        next();
    } catch {
        return next(notAuthorizedError);
    }
};