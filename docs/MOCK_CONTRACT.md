# Mock API Contract — MASSAJ ACADEMY

> **Muhim eslatma:** Ushbu hujjatdagi barcha endpointlar, request va response shakllari **taklif qilingan contract** hisoblanadi (`docs/openapi.json` hali mavjud bo‘lmagani uchun MSW mock rejimda ishlab chiqilgan). Real backend integratsiyasi hali bajarilmagan.

---

## 1. Test hisoblar (Mock DB)

| Rol     | Telefon raqami                        | Parol       | Holat    | Ruxsat rejimi |
| ------- | ------------------------------------- | ----------- | -------- | ------------- |
| `ADMIN` | `+998901000001` (`+998 90 100 00 01`) | `Admin123!` | `ACTIVE` | `ALL`         |
| `USER`  | `+998902000001` (`+998 90 200 00 01`) | `User123!`  | `ACTIVE` | `SELECTED`    |
| `USER`  | `+998902000002` (`+998 90 200 00 02`) | `User123!`  | `ACTIVE` | `ALL`         |

---

## 2. Umumiy qoidalar va Error formati

- **Base URL:** `VITE_API_BASE_URL` (default `/api`)
- **Authorization:** `Authorization: Bearer <accessToken>` (access token faqat memory ichida saqlanadi)
- **Refresh:** `credentials: 'include'` (real backendda HttpOnly cookie; mock rejimda in-memory mock session)

### Error javobi (`4xx` / `5xx`)

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Kiritilgan ma'lumotlarda xatolik mavjud",
  "fieldErrors": {
    "phone": "Bu telefon raqami allaqachon ro'yxatdan o'tgan"
  }
}
```

---

## 3. Authentication (Taklif qilingan contract)

### `POST /api/auth/login`

- **Auth:** Public
- **Request:** `{ "phone": "+998901000001", "password": "Admin123!" }`
- **Response (`200`):** `{ "accessToken": "mock-access-...", "user": AuthUser }`
- **Error codes:** `401 INVALID_CREDENTIALS`, `403 ACCOUNT_BLOCKED`

### `POST /api/auth/refresh`

- **Auth:** Refresh cookie (`credentials: 'include'`)
- **Response (`200`):** `{ "accessToken": "...", "user": AuthUser }`
- **Error codes:** `401 REFRESH_EXPIRED`, `401 REFRESH_INVALID`

### `POST /api/auth/logout`

- **Auth:** Optional Bearer
- **Response (`200`):** `{ "success": true }`

### `GET /api/auth/me`

- **Auth:** Bearer (`ADMIN | USER`)
- **Response (`200`):** `{ "user": AuthUser }`
- **Error codes:** `401 UNAUTHORIZED`

---

## 4. Admin Dashboard (Taklif qilingan contract)

### `GET /api/admin/dashboard`

- **Auth:** `ADMIN`
- **Response (`200`):** `{ stats, processingCounts, storageUsage, recentUsers, recentVideos, recentActivities }`
- **Error codes:** `401 UNAUTHORIZED`, `403 FORBIDDEN`

---

## 5. Categories & Lessons (Taklif qilingan contract)

- `GET /api/admin/categories?search=&status=` (`ADMIN`)
- `POST /api/admin/categories` (`ADMIN`)
- `GET /api/admin/categories/:categoryId` (`ADMIN`)
- `PATCH /api/admin/categories/:categoryId` (`ADMIN`)
- `PATCH /api/admin/categories/:categoryId/publish` (`ADMIN`)
- `DELETE /api/admin/categories/:categoryId` (`ADMIN`)
- `POST /api/admin/categories/:categoryId/lessons` (`ADMIN`)
- `PATCH /api/admin/lessons/:lessonId` (`ADMIN`)
- `PATCH /api/admin/lessons/:lessonId/publish` (`ADMIN`, `READY` bo‘lmasa `400 LESSON_NOT_READY`)
- `DELETE /api/admin/lessons/:lessonId` (`ADMIN`)
- `PATCH /api/admin/categories/:categoryId/lessons/reorder` (`ADMIN`, `{ "lessonIds": string[] }`)

---

## 6. Video Upload & Media Processing (Taklif qilingan contract)

> **Mock vs Real Backend farqi:** Mock rejimda upload progress va FFmpeg/transcoding processing simulyatsiya qilinadi (`Blob.slice` bo‘laklari xotiradagi mock sessiyaga boradi; 25 MB gacha test kliplari lokal playback uchun saqlanadi). Real backendda S3/R2/MinIO presigned multipart URL yoki chunk upload va real transcoding worker ishlatiladi.

### `POST /api/admin/uploads/initiate`

- **Auth:** `ADMIN`
- **Request:**
  ```json
  {
    "categoryId": "cat-1",
    "title": "Yangi videodars",
    "description": "Izoh",
    "sortOrder": 5,
    "isPublished": false,
    "fileName": "lesson.webm",
    "fileSize": 1048576,
    "mimeType": "video/webm",
    "durationSeconds": 180
  }
  ```
- **Response (`201`):** `{ "uploadId": "upl-...", "lessonId": "les-...", "chunkSizeBytes": 524288, "totalParts": 2 }`
- **Error codes:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

### `POST /api/admin/lessons/:lessonId/replace-video/initiate`

- **Auth:** `ADMIN`
- **Request:** `{ "fileName": "string", "fileSize": 1048576, "mimeType": "video/mp4", "durationSeconds": 200 }`
- **Response (`201`):** `{ "uploadId": "upl-...", "lessonId": "les-...", "chunkSizeBytes": 524288, "totalParts": 2 }`
- **Izoh:** Yangi video `PROCESSING` jarayonida bo‘lganda eski darslik holati saqlanib qoladi.

### `PUT /api/admin/uploads/:uploadId/parts/:partNumber`

- **Auth:** `ADMIN`
- **Request:** `multipart/form-data` (`partNumber`, `chunk`)
- **Response (`200`):** `{ "partNumber": 1, "etag": "\"mock-etag-...\"" }`
- **Error codes:** `404 UPLOAD_NOT_ACTIVE`, `500 UPLOAD_FAILED`

### `POST /api/admin/uploads/:uploadId/complete`

- **Auth:** `ADMIN`
- **Request:** `{ "parts": [{ "partNumber": 1, "etag": "..." }] }`
- **Response (`200`):** `{ "lesson": Lesson }` (`processingStatus: "PROCESSING"`, `isPublished: false`)

### `POST /api/admin/uploads/:uploadId/cancel`

- **Auth:** `ADMIN`
- **Response (`200`):** `{ "success": true }`

### `GET /api/admin/media/:lessonId/status`

- **Auth:** `ADMIN`
- **Response (`200`):** `{ "lessonId": "les-...", "processingStatus": "PROCESSING | READY | FAILED", "progressPercent": 55, "errorMessage"?: "..." }`

### `POST /api/admin/media/:lessonId/retry`

- **Auth:** `ADMIN`
- **Response (`200`):** `{ "lesson": Lesson }`

---

## 7. User Management (Taklif qilingan contract)

- `GET /api/admin/users?page=1&limit=8&search=&status=&accessMode=` (`ADMIN`)
- `GET /api/admin/users/:userId` (`ADMIN`)
- `POST /api/admin/users` (`ADMIN`, `409 PHONE_ALREADY_EXISTS`)
- `PATCH /api/admin/users/:userId` (`ADMIN`, `409 PHONE_ALREADY_EXISTS`)
- `PATCH /api/admin/users/:userId/password` (`ADMIN`)
- `PATCH /api/admin/users/:userId/status` (`ADMIN`, `400 SELF_BLOCK_FORBIDDEN`)
- `DELETE /api/admin/users/:userId` (`ADMIN`, `400 SELF_DELETE_FORBIDDEN`)

---

## 8. Granular Permissions (Taklif qilingan contract)

### `GET /api/admin/users/:userId/access`

- **Auth:** `ADMIN`
- **Response (`200`):**
  ```json
  {
    "user": UserRecord,
    "access": {
      "mode": "SELECTED",
      "categoryIds": ["cat-1"],
      "lessonIds": ["les-201", "les-202"],
      "version": 1
    },
    "tree": [
      {
        "id": "cat-1",
        "title": "Oyoq massaji",
        "isPublished": true,
        "lessons": []
      }
    ]
  }
  ```

### `PUT /api/admin/users/:userId/access`

- **Auth:** `ADMIN`
- **Request:** `{ "mode": "ALL | SELECTED", "categoryIds": ["cat-1"], "lessonIds": ["les-201"], "version": 1 }`
- **Response (`200`):** `{ "user": UserRecord, "access": UserAccess }`
- **Error codes:**
  - `409 VERSION_CONFLICT`: `{ "code": "VERSION_CONFLICT", "message": "...", "currentAccess": UserAccess }`

---

## 9. User Learning Portal & Playback (Taklif qilingan contract)

> **Mock vs Real Backend farqi:** Mock rejimda ruxsat tekshiruvi `src/mocks/db.ts` dagi `getAccessibleLessonsForUser` orqali bajariladi va stream `/api/mock-media/:lessonId` orqali beriladi. Haqiqiy video himoyasi (signed HLS playlist/segment URL, DRM/token verification, server-side RBAC) faqat real backendga bog‘liq.

### `GET /api/learning/categories`

- **Auth:** `USER` (active)
- **Response (`200`):** Faqat userga ruxsat berilgan va kamida 1 ta `PUBLISHED + READY` darsi bor bo‘limlar.

### `GET /api/learning/categories/:categoryId`

- **Auth:** `USER` (active)
- **Response (`200`):** `{ "category": { ... }, "lessons": [LearningLessonItem] }`
- **Error codes:** `404 RESOURCE_NOT_FOUND` (ruxsatsiz bo‘lim nomi oshkor qilinmaydi).

### `GET /api/learning/lessons/:lessonId`

- **Auth:** `USER` (active)
- **Response (`200`):** `{ "lesson": LearningLessonItem, "category": { "id": "...", "title": "..." }, "siblings": [...], "progress": LearningLessonProgress | null }`
- **Error codes:** `403 LESSON_NOT_ACCESSIBLE` (draft, processing, failed yoki ruxsatsiz dars nomi oshkor qilinmaydi).

### `POST /api/learning/lessons/:lessonId/playback-session`

- **Auth:** `USER` (active)
- **Response (`200`):**
  ```json
  {
    "sessionId": "pbs-...",
    "streamUrl": "/api/mock-media/les-101?session=pbs-...",
    "streamType": "mp4",
    "expiresAt": "2026-12-07T05:10:00.000Z",
    "refreshBeforeSeconds": 60
  }
  ```
- **Error codes:** `403 PERMISSION_DENIED`

### `POST /api/learning/lessons/:lessonId/playback-session/refresh`

- **Auth:** `USER`
- **Request:** `{ "sessionId": "pbs-..." }`
- **Response (`200`):** Yangi `PlaybackSession`
- **Error codes:** `403 PERMISSION_REVOKED`

### `PUT /api/learning/lessons/:lessonId/progress`

- **Auth:** `USER`
- **Request:** `{ "positionSeconds": 120, "durationSeconds": 745, "completed": false }`
- **Response (`200`):** `{ "progress": { "lessonId": "...", "positionSeconds": 120, "durationSeconds": 745, "completed": false, "updatedAt": "..." } }`

### `GET /api/learning/profile`

- **Auth:** `USER`
- **Response (`200`):** `{ "profile": { "id": "...", "firstName": "...", "lastName": "...", "phone": "...", "status": "ACTIVE", "assignedLessonsCount": 5, "assignedCategoriesCount": 2 } }`
- **Izoh:** Read-only; `USER` tomonidan yuboriladigan har qanday admin/mutation so‘rovi `403` qaytaradi.

---

## 10. Admin Settings (Taklif qilingan contract)

### `GET /api/admin/settings`

- **Auth:** `ADMIN`
- **Response (`200`):** `{ "profile": { "firstName": "...", "lastName": "...", "phone": "...", "role": "ADMIN" }, "platform": { "platformName": "MASSAJ ACADEMY" } }`

### `PATCH /api/admin/settings/password`

- **Auth:** `ADMIN`
- **Request:** `{ "currentPassword": "string", "newPassword": "string" }`
- **Response (`200`):** `{ "success": true, "sessionInvalidated": true }`
- **Error codes:** `400 INVALID_CURRENT_PASSWORD`, `422 VALIDATION_ERROR`

### `PATCH /api/admin/settings/platform`

- **Auth:** `ADMIN`
- **Request:** `{ "platformName": "string" }`
- **Response (`200`):** `{ "platform": { "platformName": "string" } }`
