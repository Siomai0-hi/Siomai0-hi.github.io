# Шатрын бодлого

Шатрын бодлого серверээс ачаалж, хууль ёсны нүүдлийг сервер дээр шалгана. Зөв нүүдэл хийвэл шаардлагатай албадмал хариу серверээс ирж, бодлого мат болсон үед шийдэгдсэн гэж тэмдэглэгдэнэ.

## Шаардлага

- Node.js 20.19+ эсвэл 22.12+
- npm

## Суулгах ба ажиллуулах

```sh
cd Web_biy_Daalt
npm install
```

Хоёр терминал нээгээд API болон frontend-ийг тус тус ажиллуулна:

```sh
npm run server
```

```sh
npm run dev
```

Хөтөчөөр Vite-ийн хэвлэсэн хаягийг нээнэ. Vite `/api` хүсэлтийг локал API сервер рүү дамжуулна. API-г frontend-гүйгээр `http://127.0.0.1:3001/api/health` хаягаар шалгаж болно.

## Шалгалт ба build

```sh
npm test
npm run lint
npm run build
npm run preview
```

Build-г preview хийхдээ API серверийг тусад нь ажиллуулсан байна. Vite development болон preview серверүүд `/api` хүсэлтийг API руу дамжуулна. Өөр домэйнд байрлуулах бол build хийх үед `VITE_API_BASE_URL` тохируулж, тэр origin-ийг `PUZZLE_ALLOWED_ORIGINS`-д нэмнэ.

## Тохиргоо

| Хувьсагч | Үндсэн утга | Зориулалт |
| --- | --- | --- |
| `PUZZLE_API_HOST` | `127.0.0.1` | API сонсох хаяг |
| `PUZZLE_API_PORT` | `3001` | API порт |
| `PUZZLE_ALLOWED_ORIGINS` | localhost-ийн Vite dev/preview origin-ууд | CORS зөвшөөрөх origin-ууд; таслалаар тусгаарлана |
| `VITE_API_PROXY_TARGET` | `http://127.0.0.1:3001` | Vite dev server-ийн API proxy target |
| `VITE_API_BASE_URL` | хоосон | Frontend-ээс шууд API дуудах суурь URL |

Хүртээмжтэй API-г өөр төхөөрөмж дээр нээх бол `PUZZLE_API_HOST=0.0.0.0` тохируулж, frontend-ийн origin-ийг `PUZZLE_ALLOWED_ORIGINS`-д оруулна.

## Өгөгдөл ба API

Бодлогуудыг серверийн `server/data/puzzles.json` файлд FEN, нүүх тал, хүндрэл, тайлбар, баталгаажсан UCI шийдлээр хадгална. Сервер эхлэхдээ FEN болон шийдлийн нүүдлүүдийг `chess.js`-ээр шалгана. Vite-ийн root нь зөвхөн `client/` тул puzzle JSON болон шийдлийн алхмууд browser руу статик файлаар дамжихгүй. API-ийн `/api/puzzles/next` болон төлөв/нүүдэл/сэргээх хариунуудад шийдлийн жагсаалт орохгүй.

Одоогийн API:

- `GET /api/puzzles/next` — шинэ бодлого, эхлэх байрлал болон оролдлогын ID буцаана.
- `GET /api/puzzles/:id/state?attemptId=...` — холболт тасарсны дараа серверийн бодит төлөвийг сэргээнэ.
- `POST /api/puzzles/:id/move` — `attemptId`, `from`, `to`, шаардлагатай бол `promotion` авч нүүдлийг шалгана.
- `POST /api/puzzles/:id/reset` — оролдлогыг анхны байрлалд буцаана.
- `GET /api/health` — API болон puzzle сангийн төлөвийг шалгана.

Бодлогын сан файлд тогтвортой хадгалагдана. Одоогийн хэрэглэгчийн оролдлогын явц серверийн санах ойд нэг цаг хүртэл хадгалагдах тул backend restart хийхэд идэвхтэй оролдлого шинээр эхэлнэ.
