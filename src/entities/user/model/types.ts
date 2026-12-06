export type UserRole = 'ADMIN' | 'USER';
export type UserStatus = 'ACTIVE' | 'BLOCKED';
export type AccessMode = 'ALL' | 'SELECTED';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  accessMode: AccessMode;
  createdAt: string;
}

export interface UserRecord extends AuthUser {
  assignedCategoriesCount: number;
  assignedLessonsCount: number;
}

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
