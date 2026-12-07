import { authHandlers } from './auth';
import { categoryHandlers } from './categories';
import { dashboardHandlers } from './dashboard';
import { learningHandlers } from './learning';
import { lessonHandlers } from './lessons';
import { permissionHandlers } from './permissions';
import { playbackHandlers } from './playback';
import { uploadHandlers } from './uploads';
import { userHandlers } from './users';

export const handlers = [
  ...authHandlers,
  ...dashboardHandlers,
  ...categoryHandlers,
  ...lessonHandlers,
  ...uploadHandlers,
  ...permissionHandlers,
  ...learningHandlers,
  ...playbackHandlers,
  ...userHandlers,
];
