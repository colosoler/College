import prisma from '../config/prisma';
import bcrypt from 'bcrypt';
import { Prisma, Role } from '@prisma/client';
import { CreateUserRequest, UpdateUserRequest, UserData } from '../types/user.types';
import cloudinary from '../config/cloudinary';

const MAX_USERS_PAGE_SIZE = 100;

const safeUserSelect = {
  id: true,
  name: true,
  surname: true,
  username: true,
  email: true,
  role: true,
  profilePicture: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

const safeUserWithEnrollmentSelect = {
  ...safeUserSelect,
  inscripciones: {
    where: { activo: true },
    select: {
      id: true,
      comisionId: true,
      comision: { select: { id: true, nombre: true, anio: true, turno: true } },
    },
    take: 1,
  },
} satisfies Prisma.UserSelect;

type SafeUser = Prisma.UserGetPayload<{ select: typeof safeUserSelect }>;
type SafeUserWithEnrollment = Prisma.UserGetPayload<{ select: typeof safeUserWithEnrollmentSelect }>;

export interface UserListParams {
  page?: number;
  limit?: number;
  role?: string;
  q?: string;
  includeInscripciones?: boolean;
}

export interface PaginatedUsers {
  data: UserData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

function clampPagination(page = 1, limit = 20) {
  const safePage = Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1);
  const safeLimit = Math.max(1, Math.min(MAX_USERS_PAGE_SIZE, Number.isFinite(limit) ? Math.floor(limit) : 20));
  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
}

function normalizeRole(role?: string): Role | undefined {
  if (!role) return undefined;

  const normalized = role.toUpperCase();
  if (!Object.values(Role).includes(normalized as Role)) {
    const error = new Error('Rol invalido');
    (error as any).statusCode = 400;
    throw error;
  }

  return normalized as Role;
}

function buildUserWhere({ role, q }: UserListParams): Prisma.UserWhereInput {
  const where: Prisma.UserWhereInput = {};
  const normalizedRole = normalizeRole(role);

  if (normalizedRole) {
    where.role = normalizedRole;
  }

  const search = q?.trim();
  if (search) {
    where.OR = [
      { name: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { surname: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { email: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { username: { contains: search, mode: Prisma.QueryMode.insensitive } },
    ];
  }

  return where;
}

function buildPagination(total: number, page: number, limit: number) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

function toUserData(user: SafeUser | SafeUserWithEnrollment): UserData {
  return user as unknown as UserData;
}

export async function getAllUsers(params: UserListParams = {}): Promise<PaginatedUsers> {
  const { page, limit, skip } = clampPagination(params.page, params.limit);
  const where = buildUserWhere(params);
  const select = params.includeInscripciones ? safeUserWithEnrollmentSelect : safeUserSelect;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ surname: 'asc' }, { name: 'asc' }, { id: 'asc' }],
      skip,
      take: limit,
      select,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data: users.map(toUserData),
    pagination: buildPagination(total, page, limit),
  };
}

export async function searchUsers(query: string, role?: string): Promise<PaginatedUsers> {
  return getAllUsers({
    q: query,
    role,
    limit: 20,
    includeInscripciones: role?.toUpperCase() === Role.ALUMNO,
  });
}

export async function getUserById(id: number): Promise<UserData> {
  const user = await prisma.user.findUnique({
    where: { id },
    select: safeUserSelect,
  });

  if (!user) {
    const error = new Error('User not found');
    (error as any).statusCode = 404;
    throw error;
  }

  return toUserData(user);
}

export async function createUser(data: CreateUserRequest): Promise<UserData> {
  const exists = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (exists) {
    const error = new Error('Email already registered') as any;
    error.statusCode = 409;
    throw error;
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: {
      ...data,
      password: hashedPassword,
    },
    select: safeUserSelect,
  });

  return toUserData(user);
}

export async function updateUser(id: number, data: UpdateUserRequest): Promise<UserData> {
  try {
    const updateData: Partial<UpdateUserRequest> = { ...data };
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10);
    } else {
      delete (updateData as any).password;
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: safeUserSelect,
    });

    return toUserData(user);
  } catch (e: any) {
    if (e.code === 'P2025') {
      const error = new Error('User not found') as any;
      error.statusCode = 404;
      throw error;
    }
    throw e;
  }
}

export async function deleteUser(id: number, password: string): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, password: true },
    });
    if (!user) {
      const error = new Error('User not found');
      (error as any).statusCode = 404;
      throw error;
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      const error = new Error('Contrasena incorrecta');
      (error as any).statusCode = 401;
      throw error;
    }

    await prisma.user.delete({ where: { id } });
  } catch (e: any) {
    if (e.code === 'P2025') {
      const error = new Error('User not found');
      (error as any).statusCode = 404;
      throw error;
    }
    throw e;
  }
}

export async function updateUserProfilePicture(id: number, imageUrl: string): Promise<UserData> {
  const user = await prisma.user.update({
    where: { id },
    data: { profilePicture: imageUrl },
    select: safeUserSelect,
  });

  return toUserData(user);
}

export async function deleteUserProfilePicture(id: number): Promise<UserData> {
  const currentUser = await prisma.user.findUnique({
    where: { id },
    select: { id: true, profilePicture: true },
  });
  if (!currentUser) throw new Error('User not found');

  if (currentUser.profilePicture) {
    try {
      const publicIdMatch = currentUser.profilePicture.match(/\/([^/]+)\.[a-zA-Z]+$/);
      if (publicIdMatch) {
        const publicId = publicIdMatch[1];
        await (cloudinary as any).v2.uploader.destroy(publicId);
      }
    } catch (error) {
      console.error('Error al borrar la imagen de Cloudinary', error);
    }
  }

  const user = await prisma.user.update({
    where: { id },
    data: { profilePicture: null },
    select: safeUserSelect,
  });

  return toUserData(user);
}
