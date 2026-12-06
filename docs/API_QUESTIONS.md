# API Questions & Missing Contract Items

## Blocker: `docs/openapi.json` topilmadi

Hozirgi workspace (`D:/MASSAJ-ACADEMY/`) tekshirilganda `docs/openapi.json` (hamda `docs/reference.png`) mavjud emasligi aniqlandi. Shu sababli PHASE 2 (API contract va authentication) va PHASE 3 (Admin dashboard real data) API integratsiyasi bajarilmadi.

Quyidagi contract savollari `docs/openapi.json` taqdim etilganda aniqlashtirilishi kerak:

1. **Authentication & Refresh / CSRF mexanizmi**
   - Login endpoint yo'li, request body (`phone`, `password` formati — `+998XXXXXXXXX` yoki `998XXXXXXXXX`) va response schema (`accessToken`, `user` object).
   - Refresh endpoint yo'li, HttpOnly cookie nomi, `credentials: 'include'` talabi va CSRF token header/cookie mexanizmi (agar mavjud bo'lsa).
   - Logout endpoint yo'li va `/auth/me` (yoki bootstrap session) endpointi.
2. **Multipart Video Upload usuli**
   - Upload flow presigned URL (S3/R2/MinIO multipart) orqali bajariladimi yoki backend chunk upload endpointi bormi?
   - Resume (uzilgan uploadni davom ettirish) uchun backend qaysi metadata/part ETag larni qaytaradi va qabul qiladi?
   - Processing status (`PENDING`, `PROCESSING`, `READY`, `FAILED`) polling endpointi va intervali.
3. **Playback Session & Signed Authorization**
   - Protected playback session endpointi va response formati (HLS manifest URL, signed token/cookie).
   - Signed authorization amal qilish muddati (TTL) va muddati tugashidan oldin yangilash (refresh) mexanizmi.
   - Ruxsatsiz (403) vs topilmagan (404) lesson javoblari formati.
4. **Learning Progress Endpoint**
   - Video progress (`positionSeconds`, `completed`, `durationSeconds`) yuborish endpointi, HTTP metodi (`PUT` / `PATCH` / `POST`) va payload strukturasi.
5. **Granular Permission Save Formati & Conflict Detection**
   - Permission mode (`ALL` vs `CATEGORY` vs `SELECTED` / individual lesson grant) backend request/response schema.
   - Concurrency/conflict detection uchun `ETag` headeri yoki `version` maydoni ishlatiladimi?
6. **Admin Dashboard Statistics & Settings**
   - Dashboard stat cards, recent users, recent videos, storage usage va recent activities uchun backend endpoint(lar) va maydonlar ro'yxati.
   - Platforma sozlamalari va admin parolini o'zgartirish endpointlari (parol o'zgartirilganda joriy session bekor qilinadimi).
