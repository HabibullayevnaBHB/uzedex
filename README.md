# Uzedex — darsdan karyeragacha

talaba ma'ruzadagi muhim fikrni
«Yozib ol» ovozli buyrug'i bilan yozib oladi, AI uni matnga aylantirib tartibga soladi, RAG chat
faqat talabaning o'z qaydlaridan javob beradi, ML modeli takrorlashni boshqaradi, o'zlashtirilgan
ko'nikmalar esa Uzcareer vakansiyalari bilan solishtiriladi.

> React 18 + Vite PWA · Firebase Auth (email + Google) va Firestore · Google Gemini AI · brauzer ichidagi ML · UZ / RU / EN

---

## 1. Tez ishga tushirish (5 daqiqa)

Talab: **Node.js 18+** (20 tavsiya etiladi).

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev              # http://localhost:5173
```

**Kalitlarsiz ham ishlaydi.** `.env` bo'sh bo'lsa ilova _demo rejimda_ ishlaydi:
hisob va ma'lumotlar brauzerda saqlanadi, AI o'rniga lokal ML (TF-IDF, Naive Bayes, ekstraktiv xulosa)
ishlaydi. Bu hakamlar oldida internet uzilib qolsa ham demo buzilmasligi uchun ataylab qilingan.

Demo uchun: ro'yxatdan o'ting → Bosh sahifada **«Demo ma'lumotlarni yuklash»** tugmasini bosing.

Model nomlari vaqt o'tishi bilan yangilanadi: ishlamasa AI Studio'dagi joriy model nomini yozing.

**Muhim (xavfsizlik):** `VITE_` kalit brauzerga tushadi. Hakaton uchun bu normal, lekin Google Cloud
Console → Credentials'da kalitni **HTTP referrer** (domeningiz) bilan cheklang.
Production uchun **proxy** ishlating (4-bo'lim).

AI nimalar qiladi:
| Vazifa | Qayerda |
|---|---|
| Audio → matn (UZ/RU/EN) | `src/lib/ai.js` → `transcribeAudio` (Gemini audio input) |
| Sarlavha, 2 gaplik xulosa, teglar, ko'nikmalar, 3–5 kartochka (JSON) | `enrichNote` |
| Embedding (768 o'lcham) semantik qidiruv uchun | `embed` |
| RAG chat: top-5 manba, iqtiboslar [1], 6 ta oxirgi savol-javob xotirasi | `ragAnswer` |
| Suhbat savollari + yetishmayotgan ko'nikmalar rejasi | `interviewPrep` |

## 4. Backend: Cloud Functions va Firestore qoidalari

`functions/` modullarga bo'lingan:

| Fayl              | Nima qiladi                                                                                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/ai.js`       | Gemini proxy: kalit serverda, Firebase ID token tekshiruvi, kunlik limit (300), bloklangan foydalanuvchi rad etiladi                                                                            |
| `src/admin.js`    | Admin panel callable'lari: `adminCreateUser`, `adminSetRole`, `adminSetDisabled`, `adminSetPassword`, `adminDeleteUser`. Har biri chaqiruvchining huquqini tekshiradi va audit jurnaliga yozadi |
| `src/payments.js` | `paymentWebhook`: Payme/Click to'lovi → tranzaksiya, komissiya taqsimoti (Pro 100%, tadbir 10%, dars 15%, shartnoma ≤ 20%), Pro tarifni yoqish. Idempotent                                      |
| `src/triggers.js` | `onUserCreated` (har yangi hisob uchun `users/{uid}`), `nightly` (muddati tugagan shartnomalar, oylik hamkor to'lovlari)                                                                        |
| `src/common.js`   | Rollar/huquqlar (klient bilan bir xil nomlar), `requirePerm`, audit                                                                                                                             |

`firestore.rules` rollarga asoslangan: rol `users/{uid}.role` da, huquqlar `roles/{rol}.permissions` da
(admin panelda tahrirlanadi). Foydalanuvchi o'z rolini, holatini, tashkilotini o'zgartira olmaydi;
audit jurnali faqat qo'shiladi (o'zgartirish/o'chirish taqiqlangan); HR faqat o'z tashkiloti arizalarini o'qiydi.

```bash
npm i -g firebase-tools
firebase login
firebase use --add                       # loyihangizni tanlang
cd functions && npm install && cd ..
firebase functions:secrets:set GEMINI_API_KEY
firebase functions:secrets:set PAYMENT_WEBHOOK_SECRET
firebase deploy --only functions,firestore:rules
```

So'ng `.env` da `VITE_AI_PROXY_URL=https://europe-west1-<project>.cloudfunctions.net/ai` qiling va
`VITE_GEMINI_API_KEY` ni o'chiring. (Cloud Functions uchun Blaze tarif kerak.)

## 4a. Admin panel

Manzil: **`/admin`** (yoki ilovada xodimlar uchun chap menyudagi «Admin panel»). Talabalar kirishidan
alohida: faqat xodim hisobi (admin, moderator, moliya, qo'llab-quvvatlash yoki siz yaratgan rol) bilan ochiladi.

**Demo rejimda kirish** (Firebase kalitlarisiz):

| Hisob                   | Parol         | Rol                                                                  |
| ----------------------- | ------------- | -------------------------------------------------------------------- |
| `admin@uzedex.uz`       | `Uzedex@2026` | Super admin (`.env` dagi `VITE_ADMIN_EMAIL` / `VITE_ADMIN_PASSWORD`) |
| `nodir.admin@uzedex.uz` | `Demo@2026`   | Administrator                                                        |
| `moderator@uzedex.uz`   | `Demo@2026`   | Moderator                                                            |
| `finance@uzedex.uz`     | `Demo@2026`   | Moliya bo'limi                                                       |
| `hr@silkcode.uz`        | `Demo@2026`   | HR (Silk Code Labs), ilovadagi tashkilot kabineti                    |

Birinchi kirishda 86 ta demo foydalanuvchi, 6 ta tashkilot, shartnomalar va 12 oylik tranzaksiyalar yaratiladi,
shunda diagrammalar bo'sh bo'lmaydi («Sozlamalar → Demo ma'lumotlarni qayta yaratish»).

**Firebase rejimida:** odatdagidek ro'yxatdan o'ting, so'ng Firestore Console'da `users/{uid}` hujjatida
`role` maydonini `superadmin` qiling. Keyingi adminlar, HR lar va moderatorlarni panelning o'zidan qo'shasiz.

| Bo'lim             | Imkoniyatlar                                                                                                                                                                                                                                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Umumiy ko'rinish   | Foydalanuvchilar soni, yangi/faol, Pro va konversiya, MRR, oylik daromad, to'lovlar hajmi, kutilayotgan to'lovlar; manbalar bo'yicha 12 oylik daromad diagrammasi, daromad tarkibi, foydalanuvchilar o'sishi, tariflar, top tashkilotlar; «diqqat talab qiladi» ro'yxati. Har diagrammada jadval ko'rinishi |
| Foydalanuvchilar   | Qidirish, filtr (rol/holat/tarif), qo'shish, tahrirlash, parol o'zgartirish, rol va Pro berish, bloklash, o'chirish, profil va to'lovlar tarixi, CSV                                                                                                                                                        |
| Xodimlar va HR     | Admin, moderator, moliya, HR (tashkilotga biriktirib), ustoz qo'shish                                                                                                                                                                                                                                       |
| Rollar va huquqlar | 16 ta huquq bo'yicha matritsa, yangi rol yaratish (nusxalash), huquqni berish/cheklash. Super admin qulflangan                                                                                                                                                                                              |
| Tashkilotlar       | CRUD, STIR, tarif (10/15/20%), tasdiqlash belgisi, HR lar soni, olingan komissiya                                                                                                                                                                                                                           |
| Shartnomalar       | CRUD, komissiya avtomatik (ishga olinganlar × maosh × stavka, 20% dan oshmaydi), muddati tugayotganlar ogohlantirishi, komissiya to'lovini qayd etish, tariflar diagrammasi                                                                                                                                 |
| Daromad va moliya  | Davr filtri, GMV, platforma daromadi, hamkorlar ulushi, qaytarishlar; tranzaksiyalar (qaytarish), hamkorlarga to'lovlarni hisoblash va «to'landi»                                                                                                                                                           |
| Moderatsiya        | Hamkor e'lonlari (dars, amaliyot, tadbir, jamoa) tasdiqlash/rad etish/tahrirlash/o'chirish, ustozlar CRUD, chat shikoyatlari (xabarni o'chirish, muallifni bloklash)                                                                                                                                        |
| E'lonlar           | Ilova tepasidagi banner, 3 tilda, muddat bilan                                                                                                                                                                                                                                                              |
| Audit jurnali      | Kim, qachon, nima qildi; filtr va CSV                                                                                                                                                                                                                                                                       |
| Sozlamalar         | Pro narxlari, komissiya stavkalari, bepul tarif limitlari, ro'yxatdan o'tishni yopish, texnik ishlar rejimi, JSON zaxira                                                                                                                                                                                    |

## 5. Build va deploy

```bash
npm run build        # dist/ papka
npm run preview      # production buildni lokal tekshirish
```

- **Firebase Hosting:** `firebase deploy --only hosting` (`firebase.json` tayyor)
- **Vercel / Netlify:** framework = Vite, build = `npm run build`, output = `dist`,
  env qiymatlarini panelga kiriting (`vercel.json` SPA rewrite bilan tayyor).

PWA: HTTPS'da ochilganda brauzer «O'rnatish» taklif qiladi (yuqori paneldagi tugma ham bor),
ilova oflayn ochiladi (service worker, `vite-plugin-pwa`).

## 6. Bo'limlar

| Bo'lim                         | Nima qiladi                                                                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Landing**                    | Qiymat taklifi, muammo, kim uchun, maxfiylik                                                                                                                                   |
| **Kirish / ro'yxatdan o'tish** | Email+parol, Google, parolni tiklash, demo rejim                                                                                                                               |
| **Bosh sahifa**                | Qaydlar, takrorlash navbati, ketma-ket kunlar, eslab qolish %, haftalik faollik, ko'nikmalar, eng mos vakansiya                                                                |
| **Dars rejimi**                | Ma'ruzachi roziligi, «Yozib ol / Запиши / Record» wake-word, 60 s yozuv, to'lqin indikatori, «To'xtat» ovozli buyrug'i, AI natijani tahrirlab saqlash                          |
| **Qaydlar**                    | Matn yoki havola qo'shish (sahifa matni 6000 belgigacha), ma'no va so'z bo'yicha qidiruv (taqqoslash bilan), toifa filtri, o'xshash qaydlar, toifani tasdiqlash (ML o'rganadi) |
| **AI chat**                    | RAG, manbalar sanasi va o'xshashlik %, ovozli savol, 3 tilda                                                                                                                   |
| **Kartochkalar**               | SM-2 + ML eslash ehtimoli, unutish xavfi yuqorilari birinchi                                                                                                                   |
| **Bilimlar grafi**             | K-means klasterlar, ma'no bo'yicha bog'lanishlar                                                                                                                               |
| **Karyera**                    | Ko'nikmalar profili (qayd soni × o'zlashtirish), vakansiya moslik %, AI suhbat savollari va o'quv reja, Uzcareer'ga ulashish roziligi                                          |
| **ML laboratoriya**            | Klassifikator aniqligi (5-fold), confusion matrix, jonli sinov; eslab qolish modeli og'irliklari, loss grafigi, kalibrovka                                                     |
| **Sozlamalar**                 | Til, tizim holati, demo ma'lumot, JSON eksport, hammasini o'chirish, hisobni o'chirish                                                                                         |

| Bo'lim                  | Nima qiladi                                                                                                                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ustozlar va efirlar** | Ekspert ustozlar, pullik/bepul jonli (stream) darslar, chipta xaridi, Pro obunachilarga 20% chegirma, efir oynasi (Jitsi) + efir chati, yozuvlar                                                                                |
| **Amaliyot**            | Tashkilotlarning pullik (stipendiyali) va bepul (sertifikatli) amaliyot dasturlari, ko'nikma bo'yicha moslik %, AI CV tahlili orqali ariza                                                                                      |
| **Tadbirlar**           | Hiring day, hakaton, bootcamp, karyera kunlari; chipta (QR), **10% platforma komissiyasi**                                                                                                                                      |
| **Profil va CV**        | CV + portfolio muharriri, PDF/chop etish, tasdiqlangan ko'nikmalar, AI CV tahlili (moslik %, kuchli/yetishmayotgan tomonlar, maslahat) va **HR ga yuborish**, arizalar holati                                                   |
| **Jamoalar**            | Maqsad bo'yicha guruhlar, ko'nikmaga qarab tavsiya, jamoa yaratish, **Telegramga o'xshash real-time guruh chati**                                                                                                               |
| **Pro tarif**           | Oylik 29 000 / yillik 290 000 so'm (2 oy bepul), imkoniyatlar jadvali, to'lov tarixi, bepul tarif limitlari                                                                                                                     |
| **Tashkilot kabineti**  | Shartnoma tariflari Basic 10% / Standard 15% / Premium 20%, komissiya kalkulyatori, platforma daromadi, amaliyot va tadbir e'lon qilish, AI saralagan nomzodlar (HR pipeline: yuborildi → ko'rib chiqilmoqda → suhbat → taklif) |

Monetizatsiya qoidalari bitta faylda: `src/lib/commerce.js` (narxlar, limitlar, komissiyalar).
To'lov demo rejimda (pul yechilmaydi); productionda Payme/Click merchant API server tomonda ulanadi.
Ustoz darslaridan komissiya 15% deb olingan (taxmin, `LESSON_COMMISSION` da o'zgartiriladi).
Efir uchun `VITE_STREAM_BASE_URL` (standart `https://meet.jit.si`) — o'z Jitsi serveringizni qo'yishingiz mumkin.

Firestore'dagi umumiy kolleksiyalar: `lessons`, `internships`, `events`, `teams`, `applications`,
`teams/{id}/messages` (chat). Shaxsiy: `users/{uid}/profile|payments|enrollments|registrations`.
Qoidalar `firestore.rules` da yangilangan.

## 7. ML qismi (brauzerda, serverga bog'liq emas)

| Model                                | Fayl                          | Vazifa                                                                                                                                   |
| ------------------------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Multinomial **Naive Bayes**          | `src/ml/classifier.js`        | Qaydni 6 toifaga ajratadi. 3 tilli 125 misolda o'qitiladi (5-fold aniqlik ≈ 72%), foydalanuvchi tasdiqlagan qaydlar bilan shaxsiylashadi |
| **TF-IDF + kosinus**                 | `src/ml/text.js`              | Oflayn semantik qidiruv, ekstraktiv xulosa, oflayn RAG                                                                                   |
| **Gibrid qidiruv**                   | `src/context/DataContext.jsx` | 0.8·embedding + 0.2·TF-IDF + teg + toifa signali                                                                                         |
| **K-means++**                        | `src/ml/kmeans.js`            | Bilimlar grafidagi mavzu klasterlari                                                                                                     |
| **Logistik regressiya (onlayn SGD)** | `src/ml/recall.js`            | Kartochkani hozir eslash ehtimoli; har javobdan keyin qayta o'qitiladi                                                                   |
| **SM-2**                             | `src/ml/recall.js`            | Keyingi takrorlash vaqti                                                                                                                 |
| **Ko'nikma-vakansiya moslash**       | `src/ml/skills.js`            | Ko'nikma vektori × vakansiya talablari                                                                                                   |

Sozlamalar (`src/lib/ai.js → LIMITS`): PAGE_TEXT_LIMIT 6000, EMBED_NOTE_LIMIT 1500,
MIN_SIMILARITY 0.30 chat / 0.45 qidiruv, MATCH_COUNT 5 / 20, MAX_HISTORY_TURNS 6, FLASHCARD 3–5, yozuv 60 s.

## 8. Tillar

`src/i18n/{uz,ru,en}.js` va `hub.js` — barcha interfeys matnlari (499 kalit, uchala tilda to'liq). Til brauzer tilidan
avtomatik tanlanadi va eslab qolinadi. AI xulosa, kartochka va chat javoblari ham tanlangan tilda.
Wake-word va nutqni aniqlash tili ham interfeys tiliga moslanadi (`uz-UZ`, `ru-RU`, `en-US`).

## 9. Brauzer talablari

- Yozib olish (MediaRecorder): Chrome, Edge, Firefox, Safari 14.1+.
- Ovozli buyruq (Web Speech API): Chrome / Edge (desktop va Android). Boshqa brauzerlarda katta tugma ishlaydi.
- Mikrofon faqat **HTTPS** yoki `localhost` da ishlaydi.

## 10. Demo ssenariy (3 daqiqa)

1. Landing → «Bepul boshlash» → **Google orqali kirish**.
2. Bosh sahifa → «Demo ma'lumotlarni yuklash» (10 ta qayd, 30 ta kartochka).
3. **Dars rejimi** → rozilik → ovozli rejim → «Yozib ol» deb 20 soniya gapiring → «To'xtat».
   AI sarlavha, xulosa, teglar va kartochkalarni ko'rsatadi → Saqlash.
4. **AI chat** → «Hozir aytgan gapimda asosiy fikr nima edi?» → manba bilan javob.
5. **Qaydlar** → «pul tejash» → ma'no bo'yicha topiladi, so'z bo'yicha 0 (farqni ko'rsating).
6. **Kartochkalar** → 2–3 ta javob → **ML laboratoriya**da model og'irliklari o'zgarganini ko'rsating.
7. **Karyera** → moslik % → «Suhbatga tayyorlanish».
8. **Profil va CV** → CV'ni to'ldiring → «Tahlil» → AI moslik % → **HR ga yuborish**.
9. **Tashkilot kabineti → Nomzodlar** → ariza AI bali bilan ko'rinadi, holatni «Suhbat» ga o'zgartiring → talaba profilida holat yangilanadi.
10. **Tadbirlar** → chipta olish (10% komissiya izohi) → QR chipta. **Ustozlar** → dars xaridi → efirga kirish va chat.
11. **Jamoalar** → qo'shilish → guruh chatida yozish (ikki oynada ochsangiz real vaqtda ko'rinadi). **Pro** → yillik tarif.
12. Yuqoridagi UZ/RU/EN tugmasi bilan tilni almashtiring; telefonda PWA sifatida o'rnatib ko'rsating.
13. **`/admin`** → `admin@uzedex.uz` / `Uzedex@2026` → daromad diagrammalari → yangi HR qo'shish → «Rollar»da moderatorning huquqini cheklash → «Audit jurnali»da hammasi yozilganini ko'rsating.

Shovqinli zal uchun: ovozli buyruq ishlamasa katta tugma bor; internet bo'lmasa oflayn AI ishlaydi.

## 11. Loyiha tuzilmasi

```
src/
  context/   AuthContext, DataContext (qaydlar, qidiruv, ML), HubContext (CV, to'lov, ariza, jamoa, e'lonlar),
             AdminContext (admin sessiyasi, CRUD + audit)
  services/  permissions.js (rollar, huquqlar), platform.js (umumiy kolleksiyalar, audit), seed.js (admin demo ma'lumot)
  lib/       firebase.js, store.js (Firestore | localStorage), ai.js (Gemini), speech.js (Web Speech)
  ml/        text.js, classifier.js, recall.js, kmeans.js, skills.js
  data/      seed.js (ML korpus), demo.js, skills.js, vacancies.js, marketplace.js (ustoz/amaliyot/tadbir/jamoa demo)
  i18n/      uz.js, ru.js, en.js, index.jsx
  pages/     Landing, Auth, Dashboard, Lecture, Notes, Chat, Flashcards, Graph, Career, MLLab, Settings,
             Mentors, Internships, Events, Profile, Teams, Pro, Partner
  pages/admin/  AdminLogin, AdminLayout, Overview, Users (+Xodimlar), Roles, Orgs, Contracts, Finance,
             Content, Announcements, Audit, SettingsPage
  components/admin/  DataTable (qidiruv, saralash, CSV), EntityForm, Charts (SVG diagrammalar)
functions/   src/ai.js, admin.js, payments.js, triggers.js, common.js
docs/        PITCH.md — startap taqdimoti uchun material
```

Vakansiyalar va kompaniya nomlari demo uchun o'ylab topilgan; productionda Uzcareer.uz API'dan olinadi.

---

### English quick start

`npm install && cp .env.example .env && npm run dev`. Without keys the app runs in demo mode
(local account + offline ML). Add Firebase web config (enable Email/Password and Google providers,
create Firestore, deploy `firestore.rules`) and a Gemini API key to enable cloud auth and AI.
For production, deploy `functions/` and set `VITE_AI_PROXY_URL` so the key stays server-side.
