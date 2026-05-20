export interface User {
    id: number;
    name: string;
    surname: string;
    username: string;
    email: string;
    role: 'ALUMNO' | 'PROFESOR' | 'ADMIN';
    password: string;
    profilePicture: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface UserData extends Omit<User, 'password'> {
    inscripciones?: Array<{
        id: number;
        comisionId: number;
        comision: {
            id: number;
            nombre: string;
            anio: number;
            turno: string | null;
        };
    }>;
}

export interface CreateUserRequest {
    name: string;
    surname: string;
    email: string;
    password: string;
    username: string;
    role: 'ALUMNO' | 'PROFESOR' | 'ADMIN';
}


export interface UpdateUserRequest {
    name?: string;
    surname?: string;
    email?: string;
    password?: string;
    username?: string;
    profilePicture?: string | null;
}
