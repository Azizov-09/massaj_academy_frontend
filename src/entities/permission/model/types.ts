export type AccessMode = 'ALL' | 'SELECTED';

export interface UserAccess {
  mode: AccessMode;
  categoryIds: string[];
  lessonIds: string[];
  version: number;
}
