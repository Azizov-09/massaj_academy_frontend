# Mock API Contract — MASSAJ ACADEMY

> **Muhim eslatma:** Ushbu hujjatdagi barcha endpointlar, request va response shakllari **taklif qilingan contract** hisoblanadi (`docs/openapi.json` hali mavjud bo‘lmagani uchun mock rejimda ishlab chiqilgan). Backend jamoasi real OpenAPI spetsifikatsiyasini taqdim etganda `src/shared/api/` hamda feature API adapterlari shu hujjatga moslashtiriladi.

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

- **Request:**
  ```json
  { "phone": "+998901000001", "password": "Admin123!" }
  ```
- **Response (`200`):**
  ```json
  {
    "accessToken": "mock-access-...",
    "user": {
      "id": "usr-admin-1",
      "firstName": "Dilshod",
      "lastName": "Karimov",
      "phone": "+998901000001",
      "role": "ADMIN",
      "status": "ACTIVE",
      "accessMode": "ALL",
      "createdAt": "2026-01-10T08:00:00.000Z"
    }
  }
  ```

### `POST /api/auth/refresh`

- **Request:** Bo‘sh body (`credentials: 'include'`)
- **Response (`200`):** `{ "accessToken": "...", "user": { ... } }`
- **Response (`401`):** `{ "code": "REFRESH_EXPIRED", "message": "Sessiya muddati tugagan" }`

### `POST /api/auth/logout`

- **Response (`200`):** `{ "success": true }`

### `GET /api/auth/me`

- **Headers:** `Authorization: Bearer <accessToken>`
- **Response (`200`):** `{ "user": { ... } }`

---

## 4. Admin Dashboard (Taklif qilingan contract)

### `GET /api/admin/dashboard`

- **Response (`200`):**
  ```json
  {
    "stats": {
      "totalUsers": 12,
      "activeUsers": 10,
      "totalCategories": 4,
      "totalLessons": 14
    },
    "processingCounts": {
      "ready": 10,
      "processing": 2,
      "failed": 2
    },
    "storageUsage": {
      "usedBytes": 14820000000,
      "quotaBytes": 53687091200
    },
    "recentUsers": [],
    "recentVideos": [],
    "recentActivities": [
      {
        "id": "act-1",
        "action": "CATEGORY_CREATED",
        "description": "Yangi bo‘lim qo‘shildi: Oyoq massaji",
        "actorName": "Dilshod Karimov",
        "createdAt": "2026-12-01T10:30:00.000Z"
      }
    ]
  }
  ```

---

## 5. Categories & Lessons (Taklif qilingan contract)

### `GET /api/admin/categories?search=&status=`

- `status`: `ALL | PUBLISHED | DRAFT`
- **Response (`200`):** `{ "items": [Category], "total": 4 }`

### `POST /api/admin/categories`

- **Request:** `{ "title": "string", "description": "string?", "coverImageUrl": "string?", "isPublished": false }`
- **Response (`201`):** `Category`

### `GET /api/admin/categories/:categoryId`

- **Response (`200`):** `{ "category": Category, "lessons": Lesson[] }`

### `PATCH /api/admin/categories/:categoryId`

- **Request:** `{ "title"?: "string", "description"?: "string", "coverImageUrl"?: "string" }`
- **Response (`200`):** `Category`

### `PATCH /api/admin/categories/:categoryId/publish`

- **Request:** `{ "isPublished": true }`
- **Response (`200`):** `Category`

### `DELETE /api/admin/categories/:categoryId`

- **Response (`200`):** `{ "success": true }`

### `POST /api/admin/categories/:categoryId/lessons`

- **Request:** `{ "title": "string", "description": "string?", "durationSeconds": 600, "thumbnailUrl": "string?", "isPublished": false }`
- **Response (`201`):** `Lesson`

### `PATCH /api/admin/lessons/:lessonId`

- **Request:** `{ "title"?: "string", "description"?: "string", "durationSeconds"?: 600, "thumbnailUrl"?: "string", "isPublished"?: true }`
- **Response (`200`):** `Lesson`

### `PATCH /api/admin/lessons/:lessonId/publish`

- **Request:** `{ "isPublished": true }`
- **Response (`200`):** `Lesson` (`READY` bo‘lmagan video uchun `400`)

### `DELETE /api/admin/lessons/:lessonId`

- **Response (`200`):** `{ "success": true }`

### `PATCH /api/admin/categories/:categoryId/lessons/reorder`

- **Request:** `{ "lessonIds": ["les-1", "les-2", "les-3"] }`
- **Response (`200`):** `{ "lessons": Lesson[] }`

---

## 6. User Management (Taklif qilingan contract)

### `GET /api/admin/users?page=1&limit=10&search=&status=&accessMode=`

- `status`: `ALL | ACTIVE | BLOCKED`
- `accessMode`: `ALL_MODES | ALL | SELECTED`
- **Response (`200`):**
  ```json
  {
    "items": [UserRecord],
    "meta": {
      "page": 1,
      "limit": 10,
      "total": 12,
      "totalPages": 2
    }
  }
  ```

### `GET /api/admin/users/:userId`

- **Response (`200`):** `UserRecord`

### `POST /api/admin/users`

- **Request:** `{ "firstName": "string", "lastName": "string", "phone": "+998XXXXXXXXX", "password": "string" }`
- **Response (`201`):** `UserRecord`

### `PATCH /api/admin/users/:userId`

- **Request:** `{ "firstName"?: "string", "lastName"?: "string", "phone"?: "+998XXXXXXXXX" }`
- **Response (`200`):** `UserRecord`

### `PATCH /api/admin/users/:userId/password`

- **Request:** `{ "newPassword": "string" }`
- **Response (`200`):** `{ "success": true }`

### `PATCH /api/admin/users/:userId/status`

- **Request:** `{ "status": "ACTIVE" | "BLOCKED" }`
- **Response (`200`):** `UserRecord`

### `DELETE /api/admin/users/:userId`

- **Response (`200`):** `{ "success": true }`
