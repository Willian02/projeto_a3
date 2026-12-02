import z from "zod";

export const createUserSchema = z.object({
    name: z.string().min(2, 'Nome é obrigatório').max(255),
    email: z.email('Formato de e-mail inválido'),
    password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres')
});

export const listUsersSchema = z.object({
    offset: z.coerce.number().int().min(0).optional().default(0),
    limit: z.coerce.number().int().min(1).optional().default(10),
});

export const userIdSchema = z.object({
    id: z.uuid('Formato de ID de usuário inválido')
});

export const updateUserSchema = z.object({
    name: z.string().min(2, 'Nome é obrigatório').max(255).optional(),
    email: z.email('Formato de e-mail inválido').optional(),
    password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').optional(),
    isAdmin: z.boolean().optional(),
    avatar: z.string().nullable().optional()
});