import { authHandlers } from './auth';
import { categoryHandlers } from './categories';
import { dashboardHandlers } from './dashboard';
import { lessonHandlers } from './lessons';
import { uploadHandlers } from './uploads';
import { userHandlers } from './users';

export const handlers = [
  ...authHandlers,
  ...dashboardHandlers,
  ...categoryHandlers,
  ...lessonHandlers,
  ...uploadHandlers,
  ...userHandlers,
];
