export type AccessMode = 'ALL' | 'SELECTED';

export interface UserAccess {
  accessMode: AccessMode;
  version: number;
  categoryIds: string[];
  lessonIds: string[];
}
