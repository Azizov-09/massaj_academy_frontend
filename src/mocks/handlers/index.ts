import { authHandlers } from './auth';
import { categoryHandlers } from './categories';
import { dashboardHandlers } from './dashboard';
import { lessonHandlers } from './lessons';
import { userHandlers } from './users';

export const handlers = [
  ...authHandlers,
  ...dashboardHandlers,
  ...categoryHandlers,
  ...lessonHandlers,
  ...userHandlers,
];
