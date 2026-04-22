import { User } from './user.types';
import { Request } from "express";

export interface LoginRequest {
  email: string;
  password: string;
  // COMENTADO: captchaToken removido
  // captchaToken?: string;
}

// COMENTADO: Interface de Google Auth removida
// export interface GoogleLoginRequest {
//   credential: string;
// }

export interface UserWithoutPassword extends Omit<User, 'password'> {} //Omit sirve para quitar el atributo password de user

export interface LoginResponse {
  data: {
    user: UserWithoutPassword;
    token: string;
  }, 
  success: boolean;
}

export interface AuthenticatedUser {
  id: number;
  role: 'ALUMNO' | 'PROFESOR' | 'ADMIN';
  email: string;
  name: string;
  surname: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}