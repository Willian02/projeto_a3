import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/apperror";

export const globalErrorHandler = (
    error: Error,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (error instanceof AppError) {
        res.status(error.statusCode).json({
            error: error.message,
            data: null
        });
        return;
    }

    if (error instanceof ZodError) {
        const errorMenssage = error.issues.map(err => err.message).join(', ');
        res.status(200).json({ error: errorMenssage, data: null });
        return;
    }

    console.error('Error', error);
    res.status(500).json({
        error: 'erro interno do servidor',
        data: null
    })

}