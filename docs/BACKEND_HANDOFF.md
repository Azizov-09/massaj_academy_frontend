# Backend Handoff Guide — MASSAJ ACADEMY Frontend

> Historical mock handoff. Real contract mappings and current startup/verification instructions are in [REAL_API_INTEGRATION.md](REAL_API_INTEGRATION.md). Use the generated real OpenAPI contract for new integration work.

Ushbu hujjat frontend jamoasi tomonidan ishlab chiqilgan barcha API adapterlari, kutilayotgan backend kontraktlari va real integratsiyaga o‘tish tartibini jamlaydi.

> **Muhim:** Hozirgi bosqichda frontend **MSW mock rejimida** ishlaydi. Real backend integratsiyasi hali bajarilmagan. Mock authorization va upload progress simulyatsiyalari production xavfsizligi sifatida qaralmasligi kerak.

---

## 1. Environment Variables

| O‘zgaruvchi         | Tavsif                    | Mock Dev qiymat  | Production qiymat                                                              |
| ------------------- | ------------------------- | ---------------- | ------------------------------------------------------------------------------ |
| `VITE_API_BASE_URL` | API bazaviy manzili       | `/api`           | Backend API URL (masalan `https://api.massajacademy.uz/api`)                   |
| `VITE_APP_NAME`     | Platforma nomi            | `MASSAJ ACADEMY` | `MASSAJ ACADEMY`                                                               |
| `VITE_USE_MOCK`     | MSW mock worker yoqilishi | `true`           | `false` (build’da `import.meta.env.DEV` sababli avtomatik chiqarib tashlanadi) |

---

## 2. OpenAPI Client Generatsiyasi

`docs/openapi.json` taqdim etilgach:

```bash
pnpm generate:api
```

Bu buyruq `src/shared/api/generated/schema.ts` faylini generatsiya qiladi (ADR-002 ga ko‘ra `openapi-typescript` + `openapi-fetch` tanlangan).

---

## 3. Frontend API Adapterlari Ro‘yxati

Barcha UI komponentlar faqat quyidagi feature/shared API qatlamlariga murojaat qiladi (komponentlar mock haqida bilmaydi):

1. **HTTP & Token (`src/shared/api/`)**
   - `token-store.ts`: access token faqat memory ichida (`localStorage`/`sessionStorage` ishlatilmaydi).
   - `http-client.ts`: `credentials: 'include'`, `X-CSRF-Token` (cookie mavjud bo‘lsa), `AbortSignal` va timeout, single-flight `401` refresh.
   - `errors.ts`: backend xatolarini (`code`, `message`, `fieldErrors`, qo‘shimcha `payload`) normallashtirish.

2. **Authentication (`src/features/authentication/api/auth-api.ts`)**
   - `loginApi` (`POST /auth/login`)
   - `refreshSessionApi` (`POST /auth/refresh` — real backendda `HttpOnly` refresh cookie talab qiladi)
   - `logoutApi` (`POST /auth/logout`)
   - `fetchCurrentUserApi` (`GET /auth/me`)

3. **Dashboard (`src/features/dashboard/api/dashboard-api.ts`)**
   - `fetchAdminDashboardApi` (`GET /admin/dashboard`)

4. **Categories (`src/features/category-management/api/category-api.ts`)**
   - `listCategoriesApi`, `getCategoryDetailApi`, `createCategoryApi`, `updateCategoryApi`, `toggleCategoryPublishApi`, `deleteCategoryApi`

5. **Lessons (`src/features/lesson-management/api/lesson-api.ts`)**
   - `createLessonApi`, `updateLessonApi`, `toggleLessonPublishApi`, `deleteLessonApi`, `reorderLessonsApi`

6. **Video Upload & Media Processing (`src/features/video-upload/api/upload-api.ts`)**
   - `initiateVideoUploadApi`, `initiateVideoReplacementApi`, `uploadVideoPartApi`, `completeVideoUploadApi`, `cancelVideoUploadApi`, `getMediaProcessingStatusApi`, `retryMediaProcessingApi`
   - _Backend talabi:_ katta fayllarni `Blob.slice` orqali bo‘laklab (presigned multipart yoki chunk upload) qabul qilish, transcoding holatini `PROCESSING -> READY | FAILED` ko‘rinishida qaytarish.

7. **User Management (`src/features/user-management/api/user-api.ts`)**
   - `listUsersApi` (server-side pagination + search + status + accessMode filters), `getUserDetailApi`, `createUserApi`, `updateUserApi`, `updateUserPasswordApi`, `toggleUserStatusApi`, `deleteUserApi`

8. **Granular Permissions (`src/features/permission-management/api/permission-api.ts`)**
   - `getUserAccessApi` (`GET /admin/users/:userId/access`)
   - `updateUserAccessApi` (`PUT /admin/users/:userId/access` — `version` orqali optimistic locking va `409 VERSION_CONFLICT` qaytarilishi kerak)

9. **Learning Portal (`src/features/learning-progress/api/learning-api.ts`)**
   - `getLearningCategoriesApi`, `getLearningCategoryDetailApi`, `getLearningProfileApi`
   - _Backend talabi:_ ruxsatsiz category/lesson nomlari, thumbnail URL’lari, draft/processing/failed darsliklar API javobida mutlaqo qaytmasligi kerak.

10. **Protected Playback & Progress (`src/features/video-playback/api/playback-api.ts`)**
    - `getLessonForPlayerApi`, `createPlaybackSessionApi`, `refreshPlaybackSessionApi`, `saveLessonProgressApi`
    - _Backend talabi:_ haqiqiy media himoyasi (vaqtinchalik signed HLS manifest/segment URL’lari, ruxsat bekor qilinganda session refreshni `403` bilan to‘xtatish) server tomonda ta’minlanishi shart. Frontenddagi `hls.js` va MP4 adapteri `streamType: 'hls' | 'mp4'` ni to‘g‘ridan-to‘g‘ri qo‘llab-quvvatlaydi.

11. **Admin Settings (`src/features/settings/api/settings-api.ts`)**
    - `getAdminSettingsApi`, `updateAdminPasswordApi` (joriy parol tekshiruvi va session invalidatsiyasi bilan), `updatePlatformSettingsApi`.
