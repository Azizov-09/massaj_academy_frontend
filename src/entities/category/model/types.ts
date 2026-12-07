export type PublicationStatus = 'DRAFT' | 'PUBLISHED';

export interface Category {
  id: string;
  title: string;
  description: string | null;
  coverAssetId: string | null;
  sortOrder: number;
  status: PublicationStatus;
  createdAt: string;
  updatedAt: string;
}
