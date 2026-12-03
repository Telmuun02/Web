# СӨХ Hub

Орон сууцны өмчлөгчдийн холбоо (СӨХ)-ны удирдлагын систем. Тоот, оршин суугч, сарын нэхэмжлэл ба төлбөр, засварын хүсэлт, зарлал, санал хураалт, чат, онлайн хурал, 3D өрөөг нэг дор удирдана.

Төсөл гурван хэсэгтэй:

- **backend**: REST API + WebSocket (Express + SQLite). Production нь Cloudflare Workers + D1 дээр ажилладаг
- **frontend**: вэб апп. Ажилтан `/admin/...`, оршин суугч `/...`
- **mobile**: утасны апп (Expo). Ажилтан болон оршин суугч нэг аппд (expo-router)

---

## Агуулга

- [Ашигласан технологиуд](#ашигласан-технологиуд)
  - [Ашигласан сангууд](#ашигласан-сангууд)
- [Архитектур](#архитектур)
- [Хүсэлт хэрхэн дамждаг вэ](#хүсэлт-хэрхэн-дамждаг-вэ)
- [Middleware (app.use)](#middleware-appuse)
- [Нэвтрэлт ба эрх](#нэвтрэлт-ба-эрх)
- [Хавтасны бүтэц (backend)](#хавтасны-бүтэц-backend)
- [Өгөгдлийн сан](#өгөгдлийн-сан)
- [Командууд ба deploy](#командууд-ба-deploy)
- [Лог](#лог)

---

## Ашигласан технологиуд

| Хэсэг | Технологи |
| --- | --- |
| Backend | Node.js, Express 4, Knex, bcryptjs, jsonwebtoken, pino (лог), dotenv |
| Өгөгдлийн сан | SQLite: компьютер дээр `.data/dev.sqlite`, production дээр Cloudflare D1 (`sukh-hub-asia`) |
| Hosting | Cloudflare Workers (API + вэб), R2 (хурлын бичлэг), Durable Objects (WebSocket) |
| Realtime | WebSocket: trigger → `change_log` → хүн бүрт дамжуулна |
| Онлайн хурал | WebRTC, Cloudflare Realtime SFU |
| Утас баталгаажуулалт | verify.mn (reverse SMS) |
| Чатбот | Anthropic SDK (Claude), Chimege (яриа → текст) |
| Frontend | React 19, Vite, React Router 7, MUI, axios, three.js (3D өрөө) |
| Mobile | React Native, Expo 58, expo-router, react-native-webrtc |
| CI/CD | GitHub Actions: `master` руу push хийхэд Cloudflare руу deploy |

### Ашигласан сангууд

#### Backend (`backend/package.json`)

| Сан | Хувилбар | Юунд ашигладаг вэ |
| --- | --- | --- |
| `express` | ~4.16.1 | HTTP сервер, route, middleware |
| `knex` | ^3.3.0 | SQL query builder, seed |
| `bcryptjs` | ^3.0.3 | Нууц үгийг hash хийх, шалгах |
| `jsonwebtoken` | ^9.0.3 | Нэвтрэлтийн JWT token үүсгэх, шалгах |
| `cookie-parser` | ~1.4.4 | `Cookie` header-ийг `req.cookies` болгох (вэбийн token) |
| `dotenv` | ^18.0.9 | `.env` файлаас тохиргоо (DB, нууц түлхүүр) унших |
| `morgan` | ~1.9.1 | Ирсэн request бүрийг терминалд хэвлэх |
| `pino` | ^10.4.0 | Бүтэцтэй лог (`logs/app.log`) |
| `pino-pretty` | ^13.2.0 | Терминал дахь логийг өнгөтэй, уншихад хялбар болгох |
| `ws` | ^8.23.0 | WebSocket (realtime), компьютер дээр |
| `debug` | ~2.6.9 | `bin/www`-ийн debug мэдээлэл (Express generator-оос) |
| `@anthropic-ai/sdk` | ^1.8.0 | Чатбот: Claude API-тай харилцах |

Хөгжүүлэлтийн хэрэгслүүд (`devDependencies`):

| Сан | Хувилбар | Юунд ашигладаг вэ |
| --- | --- | --- |
| `wrangler` | ^4.166.0 | Cloudflare CLI: deploy, D1 migration, `wrangler tail` (лог) |
| `mysql2` | ^3.24.6 | Зөвхөн хуучин MySQL-ээс өгөгдөл шилжүүлэхэд (`db/import-mysql.js`) |

Chimege (яриа → текст), verify.mn (SMS), Cloudflare SFU нь тусдаа сан биш. Тэдгээрийн HTTP API-г шууд дууддаг (`services/chimegeService.js`, `lib/verify.js`, `controllers/sfuController.js`).

#### Frontend (`frontend/package.json`)

| Сан | Хувилбар | Юунд ашигладаг вэ |
| --- | --- | --- |
| `react`, `react-dom` | ^19.2.8 | UI бүтээх |
| `react-router-dom` | ^7.18.4 | Хуудас хоорондын шилжилт (`/admin/...`, `/...`) |
| `axios` | ^1.21.0 | Backend API руу хүсэлт илгээх (`src/api/client.js`) |
| `@mui/material` | ^9.5.0 | Material UI компонентууд |
| `@mui/icons-material` | ^9.5.0 | Дүрс тэмдэгтүүд (icon) |
| `@emotion/react`, `@emotion/styled` | ^11.14 | MUI-ийн шаарддаг CSS-in-JS сан |
| `three` | ^0.187.0 | 3D өрөө, тавилга |
| `@react-three/fiber` | ^9.8.2 | three.js-ийг React компонентоор бичих |
| `fix-webm-duration` | ^1.0.6 | Хурлын бичлэгийн (webm) уртыг зөв болгох |

Хөгжүүлэлтийн хэрэгслүүд (`devDependencies`):

| Сан | Хувилбар | Юунд ашигладаг вэ |
| --- | --- | --- |
| `vite` | ^8.3.0 | Dev сервер, build хийх, `/api` proxy |
| `@vitejs/plugin-react` | ^6.1.1 | Vite дээр React (JSX, fast refresh) ажиллуулах |
| `eslint`, `@eslint/js` | ^10 | Кодын алдаа, хэв маягийг шалгах |
| `globals` | ^17.12.0 | ESLint-д browser-ийн глобал хувьсагчдыг (`window` гэх мэт) таниулах |
| `eslint-plugin-react-hooks` | ^7.1.1 | React hook-ийн дүрмийг шалгах |
| `eslint-plugin-react-refresh` | ^0.5.6 | Fast refresh-д тохирох export-ийг шалгах |
| `@types/react`, `@types/react-dom` | ^19.2 | Editor дээрх автомат гүйцээлт (IntelliSense) |

#### Mobile (`mobile/package.json`)

| Сан | Хувилбар | Юунд ашигладаг вэ |
| --- | --- | --- |
| `expo` | ~58.0.12 | React Native апп хөгжүүлэх, ажиллуулах платформ |
| `react-native` | 0.88.0 | Утасны native UI |
| `react` | 19.3.0 | UI логик |
| `expo-router` | ~58.0.33 | Файлд суурилсан навигаци (`app/admin/...`, `app/(resident)/...`) |
| `react-native-screens`, `react-native-safe-area-context` | ~4.30 / ~5.11 | expo-router-ийн шаарддаг дэлгэц, safe area |
| `expo-linking`, `expo-constants` | ~58.0 | Холбоос нээх, апп-ын тохиргоо унших |
| `expo-secure-store` | ~58.0.3 | Нэвтрэлтийн token-ийг утсанд нууцлалтай хадгалах |
| `react-native-webrtc` | ^155.0.1 | Онлайн хурал (WebRTC) |
| `@config-plugins/react-native-webrtc` | ^15.0.2 | WebRTC-ийн native тохиргоо (Expo plugin) |
| `expo-dev-client`, `expo-build-properties` | ~58.0 | Native модультай (WebRTC) өөрийн build хийх |
| `expo-video` | ~58.0.14 | Хурлын бичлэг тоглуулах |
| `expo-font`, `@expo-google-fonts/onest`, `@expo-google-fonts/unbounded` | | Фонт |
| `@expo/vector-icons` | ^15.0.2 | Дүрс тэмдэгтүүд (icon) |
| `expo-splash-screen`, `expo-status-bar` | ~58.0 | Эхлэлийн дэлгэц, статус мөр |

---

## Архитектур

```
Browser / Mobile
   │  fetch('/api/...')   (token: cookie эсвэл Authorization: Bearer)
   │  WebSocket /api/realtime
   ▼
bin/www (компьютер) эсвэл worker.js (Cloudflare)
   │   /api/realtime ──► lib/realtime/ (node.js эсвэл Durable Object)
   ▼
app.js ──► routes/api.js ─┬─► /auth, /messages, /sfu ...  (бүгд)
                          ├─► /admin    ──► routes/admin.js    ──► controllers/admin/*
                          └─► /resident ──► routes/resident.js ──► controllers/user/*
                                                                     │
                                           services/ (чатбот) ◄──────┤
                                           lib/storage.js (файл) ◄───┤
                                                                     ▼
                                                               db/models/*
                                                                     │
                                                               db/index.js (Knex)
                                                                     ▼
                                              SQLite (.data/dev.sqlite)  эсвэл  Cloudflare D1
```

| Давхарга | Хавтас | Үүрэг | Laravel-тай харьцуулбал |
| --- | --- | --- | --- |
| Эхлэл | `bin/www`, `worker.js` | Компьютер дээр порт дээр асаана, Cloudflare дээр Worker-оор ажиллана | `public/index.php` |
| Тохиргоо | `app.js` | Middleware, `/api` холболт, алдаа барих | `bootstrap/app.php` + `Handler.php` |
| Route | `routes/` | URL → controller функц | `routes/api.php` |
| Middleware | `middleware/` | Нэвтрэлт, эрх шалгах | `app/Http/Middleware` |
| Controller | `controllers/` | Хүсэлтийг уншиж, model дуудаж, JSON буцаана | `app/Http/Controllers` |
| Service | `services/` | Гадны API (Claude, Chimege)-тай ажиллах логик | `app/Services` |
| Model | `db/models/` | Өгөгдлийн сангийн query-нууд | `app/Models` |
| Migration | `migrations/*.sql` | Хүснэгтийн бүтэц (D1-ийн формат) | `database/migrations` |
| Realtime | `lib/realtime/` | WebSocket: өөрчлөлтийг шууд дамжуулах, онлайн хурлын signaling | Laravel Reverb / Broadcasting |
| Seed | `db/seeds/` | Туршилтын өгөгдөл | `database/seeders` |
| Лог | `lib/logger.js` | Терминал болон `logs/app.log`, Cloudflare дээр Workers Logs | `Log::` facade |

Browser өгөгдлийн сан руу хэзээ ч шууд хандахгүй. Бүх хүсэлт backend API-аар дамжина.

---

## Хүсэлт хэрхэн дамждаг вэ

Жишээ: оршин суугч өөрийн төлбөрийг харах `GET /api/resident/pay`

1. **`bin/www`** (Cloudflare дээр `worker.js`): сервер request-ийг хүлээн авч `app.js` руу өгнө.
2. **`app.js`**: morgan терминалд хэвлэж (зөвхөн компьютер дээр), JSON body болон cookie-г уншаад `/api`-г `routes/api.js` руу дамжуулна.
3. **`routes/api.js`**: `/resident` бүлэгт `auth` болон `requireRole('user')` хамгаалалт тавьсан.
   - `middleware/auth.js`: token-ийг шалгаад `req.user = { id, role }` болгоно. Token байхгүй бол **401**.
   - `middleware/requireRole.js`: role таарахгүй бол **403**.
4. **`routes/resident.js`**: `/pay` замыг `payController.show` руу илгээнэ.
5. **`controllers/user/payController.js`**: `helpers.currentResident(req)`-ээр хэрэглэгч болон тоотыг олоод model-ууд руу хандана.
6. **`db/models/*`**: Knex-ээр SQLite (D1)-ээс өгөгдөл авна.
7. Controller JSON хариу буцаана. Алдаа гарвал `next(err)` дуудаж, хариуг `app.js`-ийн алдааны handler өгнө.

---

## Middleware (app.use)

`app.use(...)` нь **middleware бүртгэнэ**. Request ирэх бүрт controller-т хүрэхээс өмнө эдгээр функц бичигдсэн дарааллаараа ажиллана. Laravel-ийн `Kernel.php` дахь global middleware-тэй адил санаа.

Middleware нь `(req, res, next)` гэсэн 3 параметр авдаг энгийн функц бөгөөд дараах хоёрын аль нэгийг хийнэ:
- `req`-д ямар нэг зүйл нэмээд `next()` дуудаж дараагийнх руу шилжүүлнэ,
- эсвэл `res.json(...)`-оор шууд хариу өгч урсгалыг зогсооно.

```js
app.use(function (req, res, next) {
  console.log('хүсэлт ирлээ');
  next(); // дараагийн middleware руу
});
```

### app.js дахь middleware-үүд

| Middleware | Юу хийдэг | Үгүй бол юу болох вэ |
| --- | --- | --- |
| `morgan('dev')` | Request бүрийг терминалд хэвлэнэ: `GET /api/admin/units 200 15ms`. Чатботын замуудыг алгасна | Ямар request ирснийг харахгүй |
| `express.json()` | Body-д ирсэн JSON текстийг объект болгоод `req.body`-д хийнэ | `req.body` нь `undefined` болно |
| `express.urlencoded()` | HTML form-оор ирсэн `name=Bat&age=20` өгөгдлийг `req.body` болгоно | Form-ийн өгөгдөл уншигдахгүй |
| `cookieParser()` | `Cookie: token=...` header-ийг задлаад `req.cookies.token` болгоно | `auth.js` cookie-ээс token олохгүй тул вэб дээр нэвтрэлт ажиллахгүй |
| `express.static('public')` | `public/` доторх файлуудыг шууд илгээнэ | Статик файлууд нээгдэхгүй |

### Жишээ: cookieParser → auth

1. `authController.login` нь `res.cookie('token', token)` гэж browser-т cookie хадгална.
2. Дараагийн request бүрт browser тэр cookie-г автоматаар илгээнэ.
3. `cookieParser()` түүнийг задлаад `req.cookies.token` болгоно.
4. `middleware/auth.js` тэр token-ийг уншиж JWT шалгана.

Mobile cookie биш, `Authorization: Bearer` header ашигладаг.

### Дараалал чухал

`express.json()` болон `cookieParser()` нь `app.use('/api', apiRouter)`-ээс **өмнө** байх ёстой. Үгүй бол controller ажиллах үед `req.body`, `req.cookies` бэлэн болоогүй байна. Хамгийн сүүлд 404 handler болон 4 параметртэй `(err, req, res, next)` алдааны handler ирнэ.

---

## Нэвтрэлт ба эрх

- Ажилтан (`admins` хүснэгт) болон оршин суугч (`users` хүснэгт) **тусдаа хүснэгтэд** хадгалагдана.
- `POST /api/auth/login` нь `{ login, password, as }` хүлээж авна. `as` нь `'admin'` эсвэл `'user'`, `login` нь имэйл эсвэл утас.
- Амжилттай нэвтэрвэл JWT (`{ id, role }`) үүсгэнэ. Вэб дээр `httpOnly` cookie-д хадгална, mobile Bearer header-ээр илгээнэ.
- Ажлаас гарсан ажилтан (`active = false`) болон тоотгүй оршин суугч нэвтэрч чадахгүй.
- Хамгаалалтыг `routes/api.js`-д бүлэг бүрд **нэг удаа** тавьсан тул `/admin` эсвэл `/resident` дотор шинээр нэмсэн route бүр автоматаар хамгаалагдана.
- Оршин суугчийн controller-ууд хэрэглэгчийг **үргэлж** `req.user`-аас авна. Frontend-ээс ирсэн `user_id`, `unit_id`-д итгэхгүй.

---

## Хавтасны бүтэц (backend)

```
backend/
├── bin/www                  # Компьютер дээр серверийг асаана, барьж аваагүй алдааг логлоно
├── worker.js                # Cloudflare Workers-ийн эхлэл: Express, WebSocket, cron (scheduled)
├── wrangler.jsonc           # Cloudflare тохиргоо: D1, R2, Durable Object, cron, лог
├── app.js                   # Express тохиргоо, /api холболт, 404, алдаа барих
│
├── migrations/              # 0001_init.sql ... 0016 — хүснэгтийн бүтэц (SQL)
│
├── routes/
│   ├── api.js               # Эх route: /auth, /messages, /announcements/:id/comments, /sfu, /admin, /resident
│   ├── admin.js             # /api/admin/...    (ажилтан)
│   └── resident.js          # /api/resident/... (оршин суугч)
│
├── middleware/
│   ├── auth.js              # JWT шалгаж req.user тавина
│   └── requireRole.js       # Role шалгана (auth-ийн дараа)
│
├── controllers/
│   ├── authController.js    # login, logout, me
│   ├── verifyController.js  # Утсаар бүртгүүлэх, нууц үг сэргээх (verify.mn SMS)
│   ├── profileController.js # Профайл засах (хоёр role)
│   ├── messagesController.js# Чат (орцны групп, оршин суугч ↔ СӨХ)
│   ├── commentsController.js# Зарлалын сэтгэгдэл
│   ├── sfuController.js     # Онлайн хурлын Cloudflare SFU proxy
│   ├── admin/               # dashboard, invoices, requests, units, polls, announcements,
│   │                        # reports, staff, live, recordings, chat, activity
│   └── user/                # home, pay, requests, news, profile, chat, voice, meeting, room
│       └── helpers.js       # currentResident(req) гэх мэт нийтлэг функц
│
├── services/
│   ├── chatService.js       # Оршин суугчийн чатбот (Claude)
│   ├── chatTools.js         # Чатботын дууддаг функцүүд (нэхэмжлэл, хүсэлт...)
│   ├── adminChatService.js  # Ажилтны чатбот
│   ├── adminChatTools.js    # Ажилтны чатботын функцүүд
│   └── chimegeService.js    # Яриа → текст (Chimege STT)
│
├── db/
│   ├── index.js             # Knex холболт, batch() (D1-д transaction-ий оронд)
│   ├── clients/             # d1.js (Cloudflare), local.js (компьютер дээрх SQLite)
│   ├── knexfile.js          # Seed-ийн тохиргоо
│   ├── migrate.js           # migrations/*.sql-ийг локал SQLite-д хэрэгжүүлнэ
│   ├── export.js            # Локал өгөгдлийг .data/seed.sql болгоно (d1:seed)
│   ├── import-mysql.js      # Хуучин MySQL-ээс өгөгдөл шилжүүлэх
│   ├── check.js             # Холболт шалгах скрипт
│   ├── create-user.js       # Хэрэглэгч үүсгэх скрипт
│   ├── models/              # base.js (нийтлэг CRUD) + хүснэгт бүрт нэг файл
│   └── seeds/               # Demo өгөгдөл
│
├── lib/
│   ├── logger.js            # Лог (компьютер дээр pino, Cloudflare дээр console JSON)
│   ├── runtime.js           # isWorker: Cloudflare дээр ажиллаж байгаа эсэх
│   ├── realtime/            # changes.js (нийтлэг логик), node.js (компьютер), durable.js (Cloudflare),
│   │                        # identify.js (хэн бэ), meeting.js (хурлын signaling)
│   ├── storage.js           # Файл: Cloudflare дээр R2, компьютер дээр .data/files/
│   ├── verify.js            # verify.mn SMS баталгаажуулалт
│   ├── furniture.js         # 3D өрөөний тавилгын каталог
│   └── time.js              # Цагийн туслах функц
├── scripts/                 # logs.js, clear-logs.js
├── logs/                    # Лог файлууд
└── public/                  # Статик файлууд
```

---

## Өгөгдлийн сан

| Хүснэгт | Агуулга |
| --- | --- |
| `buildings` | Байр |
| `entrances` | Орц (байранд харьяалагдана, давхрын тоо, хариуцсан ажилтан) |
| `units` | Тоот (орцонд харьяалагдана) |
| `users` | Оршин суугч (тоотод холбогдоно) |
| `admins` | СӨХ-ийн ажилтан (`active`: устгахгүй, идэвхгүй болгоно) |
| `invoices` | Сарын нэхэмжлэл, `unique(unit_id, period)` |
| `payments` | Төлбөр (нэхэмжлэлд холбогдоно) |
| `requests` | Засварын хүсэлт (засварчин томилж болно) |
| `announcements` | Зарлал (`entrance_id = NULL` бол бүх орцод) |
| `polls`, `poll_options`, `poll_votes` | Санал хураалт, нэг тоот нэг санал |
| `invoice_lines` | Нэхэмжлэлийн задаргаа (хураамж, лифт, хамгаалалт, хог), нийлбэр = `invoices.amount` |
| `meetings`, `meeting_agenda` | Хурал ба хэлэлцэх асуудал. Хурал дээр санал хураах асуудал `poll_id`-аар санал хураалттай холбогдоно |
| `expenses` | СӨХ-ийн зарлага ангиллаар. Нөөц сан = нийт төлбөр − нийт зарлага (тооцоолно) |
| `change_log` | Realtime: trigger-ууд INSERT/UPDATE/DELETE бүрийг бичнэ, WebSocket-оор дамжуулна. Сүүлийн 1000 мөрийг хадгална |
| `chat_messages`, `chat_reads` | Чат: орцны групп (`entrance:<id>`) ба тоот ↔ СӨХ (`soh:<unit_id>`), хэн хаана хүртэл уншсан |
| `phone_verifications` | verify.mn SMS-ээр утас баталгаажуулах session (IP-тэй) |
| `announcement_comments` | Зарлалын сэтгэгдэл (оршин суугч ба ажилтан), зарлал устахад хамт устана |
| `room_items` | 3D өрөөний тавилга (тоотынх): нэр, байрлал, эргэлт, өнгө |
| `recordings` | Хурлын бичлэг. Файл нь R2-д (`file_key`), энд зөвхөн мэдээлэл |
| `room_album` | Жил бүрийн 12/31 23:59-д өрөөний хуулбар (cron) |

Сүүлд нэмэгдсэн баганууд:

| Багана | Юунд |
| --- | --- |
| `requests.anonymous` | Нэргүй хүсэлт |
| `users.unit_id` хоосон байж болно | Өөрөө утсаар бүртгүүлсэн хүнийг ажилтан дараа нь тоотод холбоно. Нэвтрэх нь утас + нууц үгээр |
| `units.stars` | Оршин суугчийн од (тавилга авахад) |
| `entrances.units_per_floor` | Давхар бүрийн тоотын тоо |
| `announcements.meeting_id`, `meetings.entrance_id` | Хурлын зарлал, орцны хурал |

### Migration

Хүснэгтийн бүтэц `backend/migrations/` доторх дугаарласан SQL файлуудад байна. Шинэ өөрчлөлт бүрт дараагийн дугаартай файл нэмнэ, хуучин файлыг засахгүй.

- Компьютер дээр: `npm run migrate` (`.data/dev.sqlite`)
- Production: `npm run d1:migrate`. Мөн `master` руу push хийх бүрт GitHub Actions автоматаар ажиллуулна

Дүрмүүд:

- Мөнгөн дүнг бүхэл тоогоор (₮) хадгална.
- Санхүүгийн түүх болон саналыг устгахгүй: FK-ууд `RESTRICT`.
- Нууц үгийг зөвхөн bcrypt hash хэлбэрээр хадгална.

### Model-ууд

Model бүр `base.js`-ийн нийтлэг CRUD функцүүдийг (`all`, `find`, `where`, `create`, `update`, `remove`) авч, өөрт хэрэгтэй query-нуудыг нэмдэг.

```js
var { Units, Invoices } = require('../db/models');
```

---

## Командууд ба deploy

`backend/` дотор:

| Команд | Юу хийдэг |
| --- | --- |
| `npm run dev` | Компьютер дээр сервер асаана (SQLite + WebSocket) |
| `npm run migrate` | Migration-уудыг локал SQLite-д хэрэгжүүлнэ |
| `npm run seed` | Demo өгөгдөл оруулна |
| `npm run user:create` | Хэрэглэгч үүсгэнэ |
| `npm run db:check` | DB холболт шалгана |
| `npm run logs` | Локал `logs/app.log`-ийг харна |
| `npm run logs:clear` | Локал логийг цэвэрлэнэ |
| `npm run logs:production` | Cloudflare дээрх production логийг шууд харна (`wrangler tail`) |
| `npm run cf:dev` | Worker-ийг Cloudflare орчинд турших |
| `npm run d1:migrate` | Production D1-д migration хэрэгжүүлнэ |
| `npm run d1:seed` | Локал өгөгдлөөр production D1-ийг дарна (**ашиглахгүй**: жинхэнэ өгөгдөл устна) |
| `npm run deploy` | Frontend build хийгээд Cloudflare руу гараар deploy хийнэ |

`frontend/`: `npm run dev`, `npm run build`. `mobile/`: `npm start` (Expo).

**Deploy**: `master` салбар руу push хийхэд `.github/workflows/deploy.yml` автоматаар frontend-ийг build хийж, D1 migration хэрэгжүүлээд Worker-ийг deploy хийнэ. Нууц утгууд (`JWT_SECRET`, `VERIFY_API_KEY`, `SFU_TOKEN`...) кодонд биш, `npx wrangler secret put`-оор Cloudflare-д хадгалагдана.

Production: https://sukh-hub.b-telmuun0325.workers.dev

---

## Лог

Логийг бүгд `lib/logger.js`-ээр бичнэ. Хаана хадгалагдах нь орчноос хамаарна:

| Орчин | Хаана | Яаж харах |
| --- | --- | --- |
| Компьютер | Терминал (өнгөтэй) + `logs/app.log` (JSON) | `npm run logs` |
| Cloudflare (production) | Workers Logs (`observability.enabled`). Файлд бичих боломжгүй | Dashboard → Workers → sukh-hub → Logs, эсвэл `npm run logs:production` |

Production лог компьютер руу автоматаар ирэхгүй. `logs:production` зөвхөн ажиллаж байх хугацаандаа гарсан логийг харуулна.

- Хөгжүүлэлтэд `debug`, production-д `info`-оос дээших түвшний лог бичигдэнэ (`LOG_LEVEL`-ээр солино).
- Нууц үг болон token логт хэзээ ч бичигдэхгүй (`redact`).
- Чатботын лог зөвхөн файлд бичигдэнэ (`logger.fileOnly`), учир нь олон давтагдаж терминалыг дүүргэдэг.
