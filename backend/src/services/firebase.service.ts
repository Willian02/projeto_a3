import { firebaseAuth } from '../config/firebase';
import { AppError } from '../utils/apperror';

const mapFirebaseError = (error: unknown): AppError => {
    const code = (error as { code?: string })?.code;

    switch (code) {
        case 'auth/email-already-exists':
            return new AppError('E-mail já em uso', 400);
        case 'auth/invalid-email':
            return new AppError('E-mail inválido', 400);
        case 'auth/invalid-password':
        case 'auth/weak-password':
            return new AppError('A senha deve ter pelo menos 6 caracteres', 400);
        case 'auth/user-not-found':
            return new AppError('Usuário não encontrado no Firebase', 404);
        default:
            return new AppError('Erro ao comunicar com o serviço de autenticação', 500);
    }
};

export const verifyToken = async (token: string) => {
    try {
        const decodedToken = await firebaseAuth.verifyIdToken(token);

        if (!decodedToken.email) {
            throw new AppError('Não autorizado', 401);
        }

        const name = decodedToken.name?.trim() || decodedToken.email.split('@')[0];

        return {
            firebaseUid: decodedToken.uid,
            email: decodedToken.email,
            name,
        };
    } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError('Não autorizado', 401);
    }
};

export const createFirebaseUser = async (data: {
    email: string;
    password: string;
    name: string;
}) => {
    try {
        return await firebaseAuth.createUser({
            email: data.email,
            password: data.password,
            displayName: data.name,
        });
    } catch (error) {
        throw mapFirebaseError(error);
    }
};

export const updateFirebaseUser = async (
    firebaseUid: string,
    data: { email?: string; password?: string; name?: string }
) => {
    try {
        return await firebaseAuth.updateUser(firebaseUid, {
            ...(data.email ? { email: data.email } : {}),
            ...(data.password ? { password: data.password } : {}),
            ...(data.name ? { displayName: data.name } : {}),
        });
    } catch (error) {
        throw mapFirebaseError(error);
    }
};

export const deleteFirebaseUser = async (firebaseUid: string) => {
    try {
        await firebaseAuth.deleteUser(firebaseUid);
    } catch (error) {
        throw mapFirebaseError(error);
    }
};