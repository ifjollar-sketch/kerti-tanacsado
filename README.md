# Kerti tanácsadó

Öntözési, tápanyag- és vetési tanácsadó webapp veteményeshez, balkonládához és gyephez.

- **Öntözés:** FAO-56 egyszerűsített napi vízmérleg (ET0 × Kc, talaj vízkapacitása, saját esőmérő-adat), javaslat literben.
- **Időjárás:** [Open-Meteo](https://open-meteo.com/) (elmúlt 92 nap + 16 napos előrejelzés), városkeresés Open-Meteo Geocodinggal.
- **Talaj:** ISRIC SoilGrids lekérdezés, ha elérhető; egyébként térségi becslés; kézzel felülírható. Ládáknál a földkeverék.
- **Naptár:** tervezett és elvetett növények, előnevelés, talajkezelés, tápanyag-utánpótlás, betakarítás, gyepápolás havi nézetben.
- **PWA:** telefonra telepíthető, offline is megnyílik. Később Capacitorral Android- és iOS-app készíthető belőle.

## Fejlesztés

```bash
npm install
npm run dev      # helyi fejlesztői szerver
npm run build    # éles build a dist/ mappába
```

Felépítés: `src/data.ts` (törzsadatok), `src/engine.ts` (számítómotor), `src/services.ts` (API-k), `src/views/` (képernyők).

Az adatok tesztverzióban a böngésző helyi tárolójában vannak.

Licenc-figyelmeztetés: az Open-Meteo ingyenes API-ja csak nem kereskedelmi használatra szól; fizetős termékhez kereskedelmi előfizetés kell.
