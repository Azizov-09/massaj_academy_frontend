export type UserRole = 'ADMIN' | 'USER';
export type UserStatus = 'ACTIVE' | 'BLOCKED' | 'ARCHIVED';
export type AccessMode = 'ALL' | 'SELECTED';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  accessMode: AccessMode;
  accessVersion: number;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type UserRecord = AuthUser;

export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginatedMeta;
}
