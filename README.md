# DalaNuqta

Dalada namuna nuqtalarini yig'adigan, telefonga o'rnatiladigan bepul ilova: GPS, atribut, rasm. Internetsiz ishlaydi.

- Yuklash: ZIP (SHP, CSV, GeoJSON, rasmlar) va KMZ
- Nuqta va rasmlar avval telefonda saqlanadi. Google bilan kirilsa, internet bor joyda Firebase bazasiga o'zi yuboriladi va jamoa bilan ko'rinadi. Kirilmasa, hech narsa yuborilmaydi

| Fayl | Vazifasi |
|---|---|
| `index.html`, `style.css`, `app.js` | Ilova |
| `qatlam.js`, `qatlam/` | Hammaga ko'rinadigan bug'doy qatlami (Farg'ona, 2026-yil dekabr, model natijasi) |
| `bulut.js` | Firebase bilan aloqa |
| `firestore.rules` | Baza ruxsatlari (Firebase konsoliga qo'lda qo'yiladi) |
| `sw.js` | Internetsiz ishlash |
| `manifest.webmanifest`, `icon-*.png` | Telefonga o'rnatish |
| `libs/` | Leaflet, JSZip, Firebase SDK, Inter shrifti va litsenziyasi |

Muallif: Mamajonov Umidjon
