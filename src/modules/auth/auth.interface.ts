import type { UserRole } from '../../types/express.js';

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UserPublicRecord {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface UserAuthRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginResponseData {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}
