import { RequestHandler } from "express";
import * as userService from '../services/user.service';
import { AppError } from "../utils/apperror";


export const getMe: RequestHandler = async (req, res) => {
    if (!req.user) return null;

    const user = await userService.getUserByIdPublic(req.user.id);
    if (!user) throw new AppError('Usuário não encontrado', 404);

    res.json({ error: null, data: user });
}