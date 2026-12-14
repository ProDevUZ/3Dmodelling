# Ayvon Residence

React va Three.js asosidagi interaktiv namuna. Bino, balkonlar, pardoz, o‘simliklar, perspektiva va kamera dastlabki demo kodidan saqlandi. To‘rt xil individual xonadon plani va ularning qavatdagi avvalgi joylashuvi asos qilib olindi. Individual eskizlar va umumiy qavat sxemasi tasdiqlangan qurilish chizmalari emas.

## Ishga tushirish

Node.js 22.12+ yoki 24 hamda npm bilan quyidagi buyruqlarni bajaring.

```sh
npm ci
npm run dev
```

- Oyna yoki balkon tanlang. Bitta xonadonning ikkala tashqi yuzi birga ajraladi. Sichqoncha yoki barmoqni surib aylantiring. Ikki barmoq, g‘ildirak va +/− bilan masshtabni o‘zgartiring. Dron kamera balandligini o‘zgartiradi. Home yoki qaytish belgisi boshlang‘ich rakursga qaytaradi.
- Kirish belgisi yoki ro‘yxatdagi podyezdni bosing. Qavat raqami yoki «Qavat kesimi» orqali umumiy yo‘lak, lift, zinapoya va xonadon eshiklarini ko‘ring. Xonadon tanlansa, asosiy fasad ochiladi.
- `/?unit=20` 5-qavatdagi janubi-sharqiy xonadonni ko‘rsatadi. `/xonadon/20/` shu xonadonning alohida sahifasini ochadi. «Binoda ko‘rish» tanlangan ID va faol podyezd filtrini tiklaydi. `/?lite` asosiy 3D sahnani yuklamaydi.
- `/?qavat=5&view=kesim&podyezd=2` faqat ikkinchi podyezdning 5-qavat kesimini ko‘rsatadi.

## Geometriya va ma’lumotlar

`public/residence.json` ichidagi har bir xonadon `unitId`, `floorId`, `entranceId` va `slotId` ga ega. `layout.slots` konturlari, eshiklari va `layout.entrances` markaziy yo‘lak, lift, zinapoya hamda kirish koordinatalarini beradi. X o‘qi sharqqa, Z o‘qi janubga qaragan. Yo‘nalishlar demo uchun shartli. A va C g‘arbda, B va D sharqda. A va B shimolda, C va D janubda. Har bir podyezdga har qavatda ikki xonadon tegishli.

`src/facades.js` kesim poligonlarining tashqi qirralarini hisoblaydi. `src/zones.js` ulardan 64 ta xonadon yuzasi va 16 ta umumiy zona yaratadi. Barcha yuzalar bitta PlaneGeometry resursini ishlatadi. Three.js Raycaster bosilgan eng yaqin yuzani topadi. Kontur ham shu yuzadan chiziladi. Umumiy yo‘lak oynasi xonadon tanlamaydi. Tashqaridagi raqamlar mavjud kirish soyaboni ostidagi ikkita namunaviy eshikni belgilaydi. Liftlar kesimda ko‘rsatiladi. Interyer moduli faqat individual sahifada yuklanadi.

Kesimning o‘lchamlari va yuzalari demo maydonlariga moslangan. Tasdiqlangan reja olinsa, qavat konturlari, muhandislik yadrolari va fasad bog‘lanishlari qayta tekshirilishi kerak. Demo mijoz ma’lumotlarini yig‘maydi.

## Tekshirish

```sh
npm test
npm run build
npm run preview
```

Testlar poligonlar, eshiklar, maydonlar, narx chegaralari, filtrlar, yo‘nalishlar va ikkala ekran o‘lchamida fasad tanlashni tekshiradi. Statik sayt domen ildizidan ishlaydi. Build 32 ta alohida HTML yo‘lini yaratadi.

## №17 ichki sayohat

`/?unit=17` havolasi fasadni ochadi. «3D xonadonni ochish» va «3D ichkariga kirish» tugmalaridan foydalaning. `/xonadon/17/` bilan xonadon sahifasini bevosita ochish ham mumkin. WASD yoki strelkalar bilan yuring. Sichqoncha yoki barmoqni surib qarang. Telefonda chapdagi joystik bilan yuring. Dahliz, mehmonxona va balkonga o'tish tugmalari to‘siqlarni hisobga oladi. Tizimda harakatni kamaytirish yoqilgan bo‘lsa, o‘tish darhol amalga oshadi. Esc yoki × 2D planga qaytaradi. WebGL 2 topilmasa 2D plan ochiladi, CPU rejimi ham mavjud.

A planidagi 21,6 m² mehmonxona, 7,2 m² dahliz va 3,2 m² balkon maydonlari saqlangan. Eshik va derazalarning joylashuvi individual eskizdan olingan. Maydonlarni metrga o‘tkazish uchun taxmin qilingan xona enlari, balandlik, mebel va parda o‘lchamlari namunaviy. Yotoqxona, oshxona va hammomga kirish yopiq. Balkon 5-qavatning shimoliy tomonida. Ko‘cha yo‘nalishi va o‘simlik teksturalari avvalgi demo bilan umumiy. Qo‘shni binolar, mashinalar va ko‘kalamzorlar namuna.

Bino sahifasida sayohat kodi yuklanmaydi. `src/tour/plan.js` JSON dagi chizma, maydonlar va o‘tish chegaralaridan foydalanadi. `src/tour/room.js` geometriyasi o‘zgarsa `node scripts/bake.mjs` bilan yorug‘lik faylini qayta yarating (g++ va OpenMP kerak). Tayyor faylni ishlatish uchun kompilyator talab qilinmaydi. `public/ayvon17.light` har bir uch uchun uchta rang koeffitsiyentini saqlaydi. Har bir kadrda kamera, geometriya proyeksiyasi va sirtlar brauzerda hisoblanadi.

## Lokal preview

Tayyor buildni qo‘shimcha paketlarsiz ochish uchun `npm run build` dan so‘ng `node preview.mjs` buyrug‘ini bajaring. [Bino va №17](http://127.0.0.1:4173/?unit=17) yoki [xonadon sahifasini](http://127.0.0.1:4173/xonadon/17/) oching. Mahalliy serverni Ctrl+C bilan to‘xtating.
