export interface Category {
  id: string;
  title: string;
  description: string | null;
  coverImageUrl: string | null;
  isPublished: boolean;
  lessonsCount: number;
  createdAt: string;
  updatedAt: string;
}
