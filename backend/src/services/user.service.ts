import { eq, isNull } from "drizzle-orm";
import { db } from "../db/connection";
import { NewUser, User, users } from "../db/schema";
import { firebaseAuth } from "../config/firebase";
import { AppError } from "../utils/apperror";
import { deleteAvatar } from "./file.service";

export const getUserByFirebaseUid = async (firebaseUid: string) => {
    const result = await db
        .select()
        .from(users)
        .where(eq(users.firebaseUid, firebaseUid))
        .limit(1);

    const user = result[0];
    if (!user || user.deletedAt) return null;

    return user;
};

export const findOrCreateFirebaseUser = async (data: {
    firebaseUid: string;
    email: string;
    name: string;
}) => {
    const existingByUid = await getUserByFirebaseUid(data.firebaseUid);
    if (existingByUid) return existingByUid;

    const existingByEmail = await getUserByEmail(data.email, true);
    if (existingByEmail) {
        if (existingByEmail.deletedAt) return null;

        const [updated] = await db
            .update(users)
            .set({ firebaseUid: data.firebaseUid, updatedAt: new Date() })
            .where(eq(users.id, existingByEmail.id))
            .returning();

        return updated;
    }

    const [created] = await db
        .insert(users)
        .values({
            firebaseUid: data.firebaseUid,
            email: data.email,
            name: data.name,
        })
        .returning();

    return created;
};

export const createUser = async (data: {
    name: string;
    email: string;
    password: string;
    isAdmin?: boolean;
}) => {
    // 1. Verificar se o e-mail já existe no banco
    const existingUser = await getUserByEmail(data.email);
    if (existingUser) {
        throw new AppError('Email já esta em uso', 400);
    }

    // 2. Criar o usuário no Firebase Authentication
    const firebaseUser = await firebaseAuth.createUser({
        email: data.email,
        password: data.password,
        displayName: data.name,
    });

    // 3. Salvar os dados do usuário no PostgreSQL vinculados ao firebaseUid
    try {
        const result = await db
            .insert(users)
            .values({
                firebaseUid: firebaseUser.uid,
                name: data.name,
                email: data.email,
                isAdmin: data.isAdmin ?? false,
            })
            .returning();

        const user = result[0];

        // 4. Devolver os dados formatados do usuário
        return formatUser(user);
    } catch (error) {
        // Reverte a criação no Firebase caso ocorra falha ao salvar no banco
        await firebaseAuth.deleteUser(firebaseUser.uid);
        throw error;
    }
};

export const listUsers = async (offset: number = 0, limit: number = 10) => {
    const userList = await db
        .select()
        .from(users)
        .where(isNull(users.deletedAt))
        .offset(offset)
        .limit(limit);

    return userList.map(formatUser);
};

export const deleteUser = async (id: string) => {
    const result = await db
        .update(users)
        .set({ deletedAt: new Date() })
        .where(eq(users.id, id))
        .returning();

    return result[0] ?? null;
};

export const updateUser = async (
    id: string,
    data: Partial<NewUser> & { password?: string }
) => {
    const userToUpdate = await getUserById(id);
    if (!userToUpdate) throw new AppError('Usuário não encontrado', 404);

    if (data.email && data.email !== userToUpdate.email) {
        const emailInUse = await getUserByEmail(data.email, true);
        if (emailInUse) throw new AppError('E-mail já em uso', 400);
    }

    // Atualiza e-mail, senha ou nome no Firebase Authentication se forem enviados
    if (data.email || data.password || data.name) {
        await firebaseAuth.updateUser(userToUpdate.firebaseUid, {
            ...(data.email ? { email: data.email } : {}),
            ...(data.password ? { password: data.password } : {}),
            ...(data.name ? { displayName: data.name } : {}),
        });
    }

    const { password, ...updateData } = data;

    if (updateData.avatar && userToUpdate.avatar && updateData.avatar !== userToUpdate.avatar) {
        await deleteAvatar(userToUpdate.avatar);
    }

    updateData.updatedAt = new Date();
    const result = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, id))
        .returning();

    const user = result[0];
    if (!user) return null;

    return formatUser(user);
};

export const getUserById = async (id: string) => {
    const result = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

    const user = result[0];
    if (!user || user.deletedAt) return null;

    return user;
};

export const getUserByIdPublic = async (id: string) => {
    const user = await getUserById(id);
    if (!user) return null;
    return formatUser(user);
};

export const getUserByEmail = async (email: string, includeDeleted: boolean = false) => {
    const result = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    const user = result[0];
    if (!user) return null;
    if (user.deletedAt && includeDeleted === false) return null;

    return user;
};

export const formatUser = (user: User) => {
    let avatar = user.avatar;

    if (avatar && !avatar.startsWith('http')) {
        avatar = `${process.env.BASE_URL}/static/avatars/${avatar}`;
    }

    return {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar,
        isAdmin: user.isAdmin,
    };
};