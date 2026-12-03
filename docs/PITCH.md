# Uzedex — taqdimot materiali

## Bir jumlada
**Uzedex** talabaning kundalik olgan bilimini yo'qotmasdan yozib oladi, AI va ML yordamida o'zlashtirishga
yordam beradi va o'zlashtirilgan ko'nikmalarni Uzcareer.uz vakansiyalari bilan bog'laydi:
**darsdan karyeragacha bitta ekotizim**.

## Ikki loyiha qanday birlashtirildi

| Manba | Olingan g'oya | Uzedex'da |
|---|---|---|
| Uzcareer integratsiya rejasi | «Yozib ol» wake-word, 60 s yozuv, Whisper STT, LLM bilan sarlavha/xulosa/teg, RAG chat, ko'nikmalar → vakansiya | Dars rejimi, AI tahlil, AI chat, Karyera bo'limi |
| MarkMind taqdimoti | Havola/matn/ovoz saqlash, ma'no bo'yicha qidiruv, top-5 RAG va 6 ta dialog xotirasi, bilimlar grafi, avto-flashcard, avto-toifalash, 3 til, arzon infratuzilma | Qaydlar, semantik qidiruv, Bilimlar grafi, Kartochkalar, 3 til |

Texnologiya birxillashtirildi: Supabase + Whisper + GPT o'rniga **Firebase + Gemini** (bitta Google
ekotizimi, bepul tarif, audio→matn ham Gemini orqali). Bu ikki xizmatdan bittaga o'tib, xarajat va
integratsiya vaqtini kamaytiradi.

## Rejalarda hisobga olinmagan va qo'shilgan jihatlar

1. **Saqlash ≠ o'rganish.** Ikkala reja ham ma'lumotni *saqlashga* qaratilgan edi. Uzedex o'zlashtirishni
   o'lchaydi: SM-2 takrorlash + har bir kartochkani eslash ehtimolini bashorat qiluvchi **ML modeli**
   (logistik regressiya, foydalanuvchi javoblarida onlayn o'qitiladi).
2. **Ko'nikma kuchi isbotlanadi.** Vakansiyaga moslik faqat «qayd bor»ga emas, o'sha qayd kartochkalari
   qanchalik o'zlashtirilganiga qarab hisoblanadi: ish beruvchi uchun ishonchliroq signal.
3. **Huquqiy va etik tomoni.** Ma'ruzachi roziligi tasdig'i, audio saqlanmaydi (faqat matn), wake-word
   brauzerda tinglanadi, Uzcareer'ga ulashish faqat talaba roziligi bilan, JSON eksport va hisobni o'chirish.
4. **Shovqinli zal va internet uzilishi.** Katta tugma + «To'xtat» ovozli buyrug'i; AI kaliti yoki internet
   bo'lmasa lokal ML (TF-IDF, Naive Bayes, ekstraktiv xulosa) ishlaydi; PWA oflayn ochiladi, Firestore oflayn kesh.
5. **Xavfsizlik.** AI kaliti Cloud Function proxy ortida, Firebase ID token tekshiruvi, kunlik limit,
   Firestore qoidalari faqat egasiga ruxsat beradi.
6. **Tushuntiriladigan AI.** Chat javobi iqtiboslar [1] bilan, manba sanasi va o'xshashlik foizi ko'rsatiladi;
   ML laboratoriyada modellar aniqligi, confusion matrix va kalibrovka ochiq ko'rinadi.
7. **Biznes modeli va B2B** (pastda): rejada daromad manbai yo'q edi.
8. **Mobil-first PWA**: alohida mobil ilova yozmasdan telefonga o'rnatiladi.
9. **Interview prep**: vakansiya bo'yicha AI suhbat savollari + yetishmayotgan ko'nikmalar uchun 2 haftalik reja.
10. **To'liq admin panel** (`/admin`, alohida admin paroli): foydalanuvchilar, xodimlar va HR, rollar va huquqlar
    matritsasi, tashkilotlar, shartnomalar, daromad diagrammalari, hamkorlarga to'lovlar, moderatsiya, e'lonlar,
    platforma sozlamalari (narx, komissiya, limitlar) va **o'zgartirib bo'lmaydigan audit jurnali**.
11. **Ishonch va nazorat**: hamkor e'lonlari moderatsiyadan o'tadi, chatdagi xabarga shikoyat, bloklangan hisob
    kira olmaydi, HR faqat o'z tashkiloti arizalarini ko'radi, ro'yxatdan o'tishni yopish va texnik ishlar rejimi.
12. **Pul oqimi shaffof**: har bir to'lov GMV, platforma ulushi va hamkor ulushiga ajratiladi, qaytarishlar va
    oylik hamkor to'lovlari hisoblanadi; to'lov webhook'i serverda (Payme/Click) komissiyani o'zi qo'llaydi.

## Uzcareer ekotizimi (to'liq qo'shilgan)
- **Ekspert ustozlar bilan pullik jonli darslar** (stream + efir chati + yozuvlar).
- **Tashkilot ↔ talaba amaliyot dasturlari**: pullik (stipendiya) va bepul (sertifikat).
- **Tashkilotlarning kadr tayyorlash tadbirlari**: hiring day, hakaton, bootcamp.
- **Profil: CV va portfolio**, AI CV tahlili (moslik %, kuchli/yetishmayotgan tomonlar) va **HR ga yo'naltirish**; tashkilot kabinetida HR pipeline.
- **Maqsadli jamoalar** va Telegramga o'xshash guruh chati.

## Biznes modeli
- **Pro obuna:** oylik **29 000 so'm** yoki yillik **290 000 so'm** (2 oy bepul). Cheksiz AI qayd va CV tahlili, cheksiz jamoa, ustoz darslariga 20% chegirma, HR ro'yxatida ustuvorlik, efir yozuvlari. Bepul tarif: oyiga 30 AI qayd, 3 CV tahlili, 1 jamoa.
- **Tadbirlar:** har bir sotilgan chiptadan **10% komissiya**.
- **Tashkilotlar bilan shartnoma:** ishga olingan nomzodning 1-oy maoshidan **10% / 15% / 20%** (Basic / Standard / Premium).
- **Ustoz darslari:** ustoz bilan shartnoma bo'yicha komissiya (standart 15%, taxmin).
- **B2B universitetlar:** guruh bo'yicha o'zlashtirish analitikasi, kurator paneli. Talaba boshiga yillik litsenziya.
- **Uzcareer (ish beruvchilar):** tasdiqlangan ko'nikmalar bo'yicha nomzod qidirish (talaba roziligi bilan), vakansiyani targ'ib qilish.

## Asosiy ko'rsatkichlar (KPI)
Haftalik faol talabalar · qayd/talaba/hafta · 7 kunlik eslab qolish % · takrorlash yakunlanishi ·
Uzcareer profiliga ulashganlar ulushi · suhbatga chaqirilganlar soni.

## Xarajat (Firebase + Gemini)
| Bosqich | Foydalanuvchi | Oyiga |
|---|---|---|
| MVP | 500 | ~$0–3 (bepul tariflar + domen) |
| O'sish | 5 000 | ~$40–70 (Firestore + Gemini Flash + Functions) |
| Masshtab | 25 000+ | ~$150–250 |
Narxlar taxminiy, tariflar o'zgarishi mumkin. Asosiy tejash: audio saqlanmaydi, ML brauzerda ishlaydi.

## Raqobat
| | Uzedex | Notion AI | Raindrop.io | Otter.ai |
|---|---|---|---|---|
| O'zbek tili | To'liq | Qisman | Yo'q | Yo'q |
| Ovozli wake-word | Bor | Yo'q | Yo'q | Yo'q |
| Manbali RAG chat | Bor | Pullik | Yo'q | Qisman |
| Takrorlash + ML eslash modeli | Bor | Yo'q | Yo'q | Yo'q |
| Vakansiyaga bog'lash | Bor | Yo'q | Yo'q | Yo'q |

## Yo'l xaritasi
1. Brauzer kengaytmasi (bir tugmada sahifa saqlash).
2. Uzcareer.uz bilan haqiqiy API integratsiyasi va SSO.
3. Guruh / kurs bo'yicha umumiy bilim bazasi, o'qituvchi paneli.
4. Telegram bot orqali ovozli qayd yuborish.
5. Native mobil ilova (React Native), fon rejimida wake-word.
