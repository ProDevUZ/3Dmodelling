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

## Blender va Three.js

№17 sahifasidagi muqova Blender Cycles’da hisoblangan. «3D ichkariga kirish» GLB geometriyasini yuklaydi. Har kadrda kamera, perspektiva, chuqurlik va ko‘rinadigan sirtlar qayta hisoblanadi. «Avtosayr» olti rakursni to‘siqlardan chetlab o‘tuvchi yo‘l bilan bog‘laydi. Harakatni istalgan payt qo‘lda davom ettirish mumkin. Harakatni kamaytirish yoqilganda avtosayr yashiriladi.

«Kunduz», «Shom» va «Tun» bir xil modelga uch xil yorug‘lik beradi. Bular badiiy namuna. «Solishtirish» kamerani joriy rakursda to‘xtatib, ikkita kadrni shu yerda chizadi. Chegarani sursangiz, kunduz va tunni aynan bir nuqtada ko‘rasiz. «Sayrga qaytish» avvalgi yorug‘lik holatini tiklaydi. Kichik xarita faqat yurish mumkin bo‘lgan qismni ko‘rsatadi.

- `src/tour/plan.js` va `public/residence.json` xonalar maydoni, eshik va deraza o‘rni, balkon, ko‘z balandligi va to‘siqlarni belgilaydi.
- `studio/atelier.py` va `studio/street.py` Blender obyektlari, materiallar va namunaviy ko‘cha manzarasini quradi. Brauzerda ko‘cha uchun `src/tour/neighborhood.js` ishlaydi. Muqovadagi ko‘cha bilan interaktiv ko‘chada ayrim tafsilotlar farq qiladi.
- `studio/radiance.cpp` Blender geometriyasida uch xil yoritishni nur kesishuvlari orqali hisoblaydi. `studio/export.py` natijani GLB ichida saqlaydi. Sayt `public/17/catalog.json` orqali to‘rt bo‘lakni va to‘qqizta teksturani ochadi. Alohida GLB faylida teksturalar ichiga joylangan. Boshqa 3D dasturda saytning maxsus yoritish almashinuvi ishlamaydi.
- `src/tour/studio.js` koordinatalarni metrga o‘giradi. WebGL 2 va Canvas rejimlari bir xil geometriya, UV va rang ma’lumotlarini ishlatadi. CPU rejimida yaltiroqlik va tekstura filtrlash soddalashtirilgan.
- Dastlabki kod modeli va uning yorug‘lik fayli solishtirish testlari uchun saqlangan. Oddiy foydalanishda ushbu fayl yuklanmaydi.

### Modelni qayta yaratish

Oddiy sayt uchun Blender yoki C++ kompilyatori kerak bo‘lmaydi. Quyidagi ixtiyoriy buyruqlar Linux’da Blender 4.3.2, Node 24, g++ va OpenMP bilan tekshirildi. Teksturalarni yangidan yaratish uchun Python, NumPy, SciPy va Pillow zarur. Birinchi buyruq mavjud teksturalarni yangilaydi. Ikkinchisi loyihadagi GLB bo‘laklarini almashtiradi.

```sh
python3 studio/materials.py
SAVE=1 EXPORT=1 blender -b --factory-startup -t 8 --python-exit-code 1 --python studio/show.py
```

Natija odatda `/tmp/atelier/Ayvon-17.blend` va `/tmp/atelier/Ayvon-17.glb` manziliga yoziladi. Boshqa joy uchun `STUDIO_TEMP` ni belgilang. Muqovani alohida hisoblash mumkin.

```sh
SHOT=daylight WIDTH=1600 SAMPLES=384 blender -b --factory-startup -t 8 --python-exit-code 1 --python studio/show.py
convert /tmp/atelier/daylight.png -quality 83 public/17/salon.webp
```

Blenderda obyektlarni qo‘lda tahrirlash mumkin. Skriptni qayta ishga tushirish modelni koddagi ta’rifdan yaratadi. Qo‘lda kiritilgan o‘zgarishlarni alohida faylda saqlang. Mebel joyi o‘zgarsa, to‘siqlar va yorug‘likni ham yangilang.

### Bitta faylli namoyish

`node scripts/portable.mjs` buyrug‘i `dist/Ayvon-Studio.html` yaratadi. Faylni Chrome’da oching. Xonadonlar orasida yurish uchun bu nusxa manzilning `#` qismidan foydalanadi. HTML barcha modellarni ichiga oladi, shu sababli odatdagi veb-sayt uchun alohida yuklanadigan fayllardan iborat `npm run build` afzal.

## Lokal preview

Tayyor buildni qo‘shimcha paketlarsiz ochish uchun `npm run build` dan so‘ng `node preview.mjs` buyrug‘ini bajaring. [Bino va №17](http://127.0.0.1:4173/?unit=17) yoki [xonadon sahifasini](http://127.0.0.1:4173/xonadon/17/) oching. Mahalliy serverni Ctrl+C bilan to‘xtating.
