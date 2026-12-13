// Szakmai törzsadatok. Forrás: FAO-56 (Kc, gyökérmélység, p), általános magyar kertészeti gyakorlat (időzítés).

export type SoilKey = 'sand' | 'lsand' | 'loam' | 'sloam' | 'cloam' | 'clay'
export type MediaKey = 'peat' | 'coco' | 'compost' | 'mineral'
export type LawnKey = 'disz' | 'sport' | 'szaraz' | 'arnyek'
export type FeedGroup = 'h' | 'm' | 'l'

/** Hasznos vízkészlet mm / m gyökérmélység */
export const SOILS: Record<SoilKey, { name: string; taw: number; test: string }> = {
  sand: { name: 'Homok', taw: 75, test: 'nem gyúrható, pereg' },
  lsand: { name: 'Homokos vályog', taw: 110, test: 'gyenge golyó, szétesik' },
  loam: { name: 'Vályog', taw: 160, test: 'golyó és rövid henger' },
  sloam: { name: 'Iszapos vályog', taw: 180, test: 'selymes tapintás' },
  cloam: { name: 'Agyagos vályog', taw: 170, test: 'hajlítható henger, reped' },
  clay: { name: 'Agyag', taw: 150, test: 'gyűrűvé hajlítható, fényes' },
}

/** Felvehető víz a térfogat arányában */
export const MEDIA: Record<MediaKey, { name: string; avail: number }> = {
  peat: { name: 'Tőzeges virágföld', avail: 0.45 },
  coco: { name: 'Kókuszrost alapú', avail: 0.4 },
  compost: { name: 'Komposztos kerti föld keverék', avail: 0.3 },
  mineral: { name: 'Perlites, ásványi keverék', avail: 0.2 },
}

export const LAWN: Record<LawnKey, { name: string; kc: number }> = {
  disz: { name: 'Díszgyep (angolperje, csenkesz)', kc: 0.95 },
  sport: { name: 'Sport- és játékgyep', kc: 0.95 },
  szaraz: { name: 'Szárazságtűrő (nádcsenkesz)', kc: 0.8 },
  arnyek: { name: 'Árnyéktűrő', kc: 0.9 },
}

export interface Plant {
  name: string
  feed: FeedGroup
  kc: [number, number, number]
  root: number
  p: number
  days: number
  method: 'vet' | 'ültet'
  /** hónap törtszámmal, pl. 5.4 = május közepe */
  pre: [number, number] | null
  sow: [number, number][]
  harvest: [number, number][]
  box: boolean
  frost: boolean
  continuous: boolean
  leafy: boolean
}

const p = (
  name: string, feed: FeedGroup, kc: [number, number, number], root: number, pp: number, days: number,
  method: 'vet' | 'ültet', pre: [number, number] | null, sow: [number, number][], harvest: [number, number][],
  box: number, frost: number, continuous: number, leafy: number,
): Plant => ({ name, feed, kc, root, p: pp, days, method, pre, sow, harvest, box: !!box, frost: !!frost, continuous: !!continuous, leafy: !!leafy })

export const PLANTS: Record<string, Plant> = {
  paradicsom: p('Paradicsom', 'h', [0.6, 1.15, 0.8], 0.7, 0.4, 75, 'ültet', [2.8, 4], [[5.4, 6]], [[7, 10.5]], 1, 1, 1, 0),
  paprika: p('Paprika', 'h', [0.6, 1.05, 0.9], 0.5, 0.3, 80, 'ültet', [2, 3.9], [[5.4, 6]], [[7.3, 10.5]], 1, 1, 1, 0),
  uborka: p('Uborka', 'h', [0.6, 1, 0.75], 0.5, 0.5, 58, 'vet', [4.6, 5], [[5.3, 6.5]], [[7, 9.5]], 1, 1, 1, 0),
  cukkini: p('Cukkini', 'h', [0.5, 0.95, 0.75], 0.6, 0.5, 50, 'vet', [4, 5], [[5.4, 6.3]], [[6.8, 9.8]], 1, 1, 1, 0),
  kaposzta: p('Káposzta', 'h', [0.7, 1.05, 0.95], 0.5, 0.45, 90, 'ültet', [3, 4], [[4.5, 5.5]], [[7, 10.8]], 0, 0, 0, 1),
  burgonya: p('Burgonya', 'h', [0.5, 1.15, 0.75], 0.4, 0.35, 105, 'ültet', null, [[4, 4.9]], [[7, 9.8]], 0, 0, 0, 0),
  salata: p('Saláta', 'm', [0.7, 1, 0.95], 0.3, 0.3, 50, 'vet', [2, 3], [[3, 5.5], [8, 9.5]], [[5, 6.8], [9.3, 11]], 1, 0, 0, 1),
  spenot: p('Spenót', 'm', [0.7, 1, 0.95], 0.3, 0.2, 45, 'vet', null, [[3, 4], [8.7, 9.7]], [[4, 5.5], [10, 11.5]], 1, 0, 0, 1),
  sargarepa: p('Sárgarépa', 'm', [0.7, 1.05, 0.95], 0.6, 0.35, 105, 'vet', null, [[3, 5.5]], [[7, 10.8]], 1, 0, 0, 0),
  cekla: p('Cékla', 'm', [0.5, 1.05, 0.95], 0.6, 0.5, 70, 'vet', null, [[4, 6.5]], [[7, 10.5]], 0, 0, 0, 0),
  hagyma: p('Vöröshagyma (dughagyma)', 'm', [0.7, 1.05, 0.75], 0.3, 0.3, 110, 'ültet', null, [[3, 4.8]], [[7, 8.9]], 0, 0, 0, 0),
  petrezselyem: p('Petrezselyem', 'm', [0.7, 1, 0.95], 0.4, 0.35, 80, 'vet', null, [[3, 4.8], [8, 8.9]], [[7, 11.5]], 1, 0, 1, 1),
  retek: p('Retek', 'l', [0.7, 0.9, 0.85], 0.25, 0.3, 30, 'vet', null, [[3, 5.5], [8, 9.5]], [[4, 6.5], [9, 10.8]], 1, 0, 0, 0),
  bab: p('Bokorbab', 'l', [0.5, 1.05, 0.9], 0.5, 0.45, 60, 'vet', null, [[5, 7.2]], [[7, 9.8]], 1, 1, 0, 0),
  borso: p('Borsó', 'l', [0.5, 1.15, 1.1], 0.6, 0.35, 68, 'vet', null, [[3, 4.8]], [[6, 7.5]], 1, 0, 0, 0),
  bazsalikom: p('Bazsalikom', 'l', [0.6, 1, 0.9], 0.3, 0.4, 35, 'ültet', [3, 4.8], [[5.4, 6.5]], [[6.3, 10]], 1, 1, 1, 1),
  padlizsan: p('Padlizsán', 'h', [0.6, 1.05, 0.9], 0.7, 0.45, 90, 'ültet', [2, 3.5], [[5.4, 6]], [[7.5, 10]], 1, 1, 1, 0),
  sutotok: p('Sütőtök', 'h', [0.5, 1, 0.8], 1, 0.35, 110, 'vet', [4.3, 5], [[5.3, 6]], [[9, 10.5]], 0, 1, 0, 0),
  dinnye: p('Görögdinnye', 'h', [0.4, 1, 0.75], 1, 0.4, 90, 'vet', [4, 5], [[5.4, 6]], [[7.5, 9]], 0, 1, 0, 0),
  kukorica: p('Csemegekukorica', 'h', [0.3, 1.15, 1.05], 0.9, 0.5, 80, 'vet', null, [[4.8, 6.3]], [[7.3, 9.5]], 0, 1, 0, 0),
  karalabe: p('Karalábé', 'm', [0.7, 1.05, 0.95], 0.4, 0.45, 55, 'ültet', [2, 3.5], [[3.8, 5], [7, 8]], [[5.3, 7], [9, 10.8]], 1, 0, 0, 0),
  karfiol: p('Karfiol', 'h', [0.7, 1.05, 0.95], 0.5, 0.45, 85, 'ültet', [2, 3.5], [[4, 5], [6.5, 7.5]], [[6.5, 7.5], [9.5, 11]], 0, 0, 0, 0),
  brokkoli: p('Brokkoli', 'h', [0.7, 1.05, 0.95], 0.5, 0.45, 75, 'ültet', [2, 3.5], [[4, 5], [6.5, 7.5]], [[6.3, 7.3], [9.3, 11]], 0, 0, 0, 0),
  kelkaposzta: p('Kelkáposzta', 'h', [0.7, 1.05, 0.95], 0.5, 0.45, 100, 'ültet', [3, 4], [[4.5, 6]], [[8.5, 12]], 0, 0, 0, 1),
  zeller: p('Zeller', 'h', [0.7, 1.05, 1], 0.4, 0.2, 130, 'ültet', [2, 3.5], [[5, 6]], [[9, 11]], 0, 0, 0, 0),
  porehagyma: p('Póréhagyma', 'm', [0.7, 1, 0.95], 0.3, 0.3, 130, 'ültet', [2.5, 4], [[5, 6.3]], [[9, 12]], 0, 0, 0, 0),
  fokhagyma: p('Fokhagyma', 'm', [0.7, 1, 0.7], 0.3, 0.3, 250, 'ültet', null, [[9.8, 11]], [[6.8, 7.8]], 0, 0, 0, 0),
  ujhagyma: p('Újhagyma', 'l', [0.7, 1, 0.95], 0.3, 0.3, 60, 'vet', null, [[3, 5], [8, 9]], [[5, 7], [10, 11]], 1, 0, 0, 1),
  gyokerpetrezselyem: p('Petrezselyemgyökér', 'm', [0.7, 1.05, 0.95], 0.6, 0.35, 140, 'vet', null, [[3, 4.5]], [[9, 11.5]], 0, 0, 0, 0),
  mangold: p('Mángold', 'm', [0.7, 1, 0.95], 0.5, 0.3, 60, 'vet', null, [[4, 6.5]], [[6, 11]], 1, 0, 1, 1),
  rukkola: p('Rukkola', 'l', [0.7, 1, 0.95], 0.3, 0.3, 35, 'vet', null, [[3.5, 5.5], [8, 9.5]], [[4.8, 6.5], [9, 11]], 1, 0, 0, 1),
  kapor: p('Kapor', 'l', [0.7, 1, 0.9], 0.4, 0.4, 45, 'vet', null, [[3.5, 7]], [[5, 9]], 1, 0, 1, 1),
  metelohagyma: p('Metélőhagyma', 'l', [0.7, 1, 0.95], 0.3, 0.3, 60, 'vet', [2.5, 3.5], [[3.5, 5]], [[5, 10]], 1, 0, 1, 1),
  eper: p('Szamóca (eper)', 'm', [0.4, 0.85, 0.75], 0.3, 0.2, 270, 'ültet', null, [[8, 9.3], [3.3, 4.3]], [[5.2, 6.8]], 1, 0, 0, 0),
}

// ---------- Gyümölcsfák, bokrok ----------
export type FruitKey = 'alma' | 'korte' | 'szilva' | 'cseresznye' | 'meggy' | 'kajszi' | 'oszibarack' | 'dio' | 'szolo' | 'ribiszke' | 'malna'
export type FruitGroup = 'pome' | 'stone' | 'nut' | 'vine' | 'bush'
/** feladat: [hó-nap, fajta, szöveg] */
export type TreeTask = [string, 'tree' | 'feed' | 'soil', string]
export interface Fruit { name: string; group: FruitGroup; kc: number; harvest: [string, string]; extra: TreeTask[] }
export const FRUITS: Record<FruitKey, Fruit> = {
  alma: { name: 'Almafa', group: 'pome', kc: 0.95, harvest: ['08-10', '10-15'], extra: [['01-25', 'tree', 'téli metszés fagymentes napon'], ['05-10', 'tree', 'almamoly feromoncsapda kihelyezése'], ['06-10', 'tree', 'gyümölcsritkítás a júniusi hullás után']] },
  korte: { name: 'Körtefa', group: 'pome', kc: 0.95, harvest: ['08-01', '09-30'], extra: [['01-25', 'tree', 'téli metszés fagymentes napon'], ['04-20', 'tree', 'körtelevélbolha ellen ellenőrzés, szükség szerint permetezés']] },
  szilva: { name: 'Szilvafa', group: 'stone', kc: 0.9, harvest: ['08-05', '09-25'], extra: [['03-01', 'tree', 'metszés, a sűrű korona ritkítása'], ['05-20', 'tree', 'szilvamoly csapda kihelyezése']] },
  cseresznye: { name: 'Cseresznyefa', group: 'stone', kc: 0.9, harvest: ['05-25', '06-25'], extra: [['05-05', 'tree', 'cseresznyelégy ellen sárga ragacsos lapok kihelyezése'], ['07-10', 'tree', 'metszés szüret után (nyáron jobban gyógyul)']] },
  meggy: { name: 'Meggyfa', group: 'stone', kc: 0.9, harvest: ['06-20', '07-20'], extra: [['07-25', 'tree', 'metszés szüret után, moníliás vesszők visszavágása']] },
  kajszi: { name: 'Kajszibarackfa', group: 'stone', kc: 0.9, harvest: ['07-01', '07-31'], extra: [['03-20', 'tree', 'metszés virágzáskor'], ['05-25', 'tree', 'gyümölcsritkítás']] },
  oszibarack: { name: 'Őszibarackfa', group: 'stone', kc: 0.9, harvest: ['07-10', '09-15'], extra: [['02-20', 'tree', 'réztartalmú permetezés rügypattanáskor a levélfodrosodás ellen'], ['03-25', 'tree', 'metszés virágzáskor'], ['05-25', 'tree', 'gyümölcsritkítás (15–20 cm-enként egy gyümölcs)']] },
  dio: { name: 'Diófa', group: 'nut', kc: 1, harvest: ['09-10', '10-10'], extra: [['05-01', 'tree', 'baktériumos betegség ellen réztartalmú szer kihajtáskor, szükség szerint'], ['07-10', 'tree', 'dióburok-fúrólégy ellen sárga lapok'], ['08-20', 'tree', 'metszés nyár végén (télen erősen vérzik)']] },
  szolo: { name: 'Szőlő', group: 'vine', kc: 0.7, harvest: ['08-25', '10-10'], extra: [] },
  ribiszke: { name: 'Ribiszke, egres', group: 'bush', kc: 0.85, harvest: ['06-15', '07-20'], extra: [['02-15', 'tree', 'ritkító metszés: a 3–4 évesnél idősebb vesszők kivágása']] },
  malna: { name: 'Málna', group: 'bush', kc: 0.85, harvest: ['06-15', '09-20'], extra: [['03-10', 'tree', 'vesszők kötözése, a gyenge sarjak ritkítása'], ['08-10', 'tree', 'letermett vesszők kivágása tőből']] },
}
/** Csoportonként közös teendők. A permetezésnél hatóanyagot nem írunk elő: engedélyezett szer, a címke szerint. */
export const FRUIT_GROUP_TASKS: Record<FruitGroup, TreeTask[]> = {
  pome: [['02-25', 'tree', 'lemosó permetezés rügypattanás előtt (réz + paraffinolaj)'], ['04-05', 'tree', 'virágzás előtti permetezés varasodás és lisztharmat ellen (engedélyezett szer, címke szerint)'],
    ['04-28', 'tree', 'sziromhullás utáni permetezés, utána csapadékos időben 10–14 naponta'], ['05-15', 'tree', 'varasodás, lisztharmat elleni permetezés'], ['05-30', 'tree', 'varasodás, lisztharmat elleni permetezés'], ['06-15', 'tree', 'varasodás, lisztharmat elleni permetezés'],
    ['07-20', 'tree', 'nyári zöldmetszés, vízhajtások eltávolítása']],
  stone: [['02-25', 'tree', 'lemosó permetezés rügypattanás előtt (réz + paraffinolaj)'], ['03-28', 'tree', 'virágzáskori permetezés monília ellen (engedélyezett szer, címke szerint)'],
    ['04-15', 'tree', 'virágzás utáni permetezés, moníliás hajtások visszavágása']],
  nut: [],
  vine: [['02-25', 'tree', 'metszés (tőkénként 8–12 rügy szálvesszőn vagy csapon)'], ['03-15', 'tree', 'lemosó permetezés rügyfakadás előtt'], ['05-10', 'tree', 'permetezés peronoszpóra és lisztharmat ellen, nyár végéig 10–14 naponta'],
    ['05-25', 'tree', 'peronoszpóra, lisztharmat elleni permetezés'], ['06-05', 'tree', 'zöldmunka: hajtásválogatás, kötözés'], ['06-10', 'tree', 'peronoszpóra, lisztharmat elleni permetezés'], ['06-25', 'tree', 'peronoszpóra, lisztharmat elleni permetezés'],
    ['07-10', 'tree', 'peronoszpóra, lisztharmat elleni permetezés'], ['07-15', 'tree', 'csonkázás, lombritkítás a fürtök körül'], ['07-25', 'tree', 'peronoszpóra, lisztharmat elleni permetezés'], ['08-10', 'tree', 'utolsó permetezés (a szer élelmezés-egészségügyi várakozási idejét tartsd be)']],
  bush: [['02-25', 'tree', 'lemosó permetezés rügypattanás előtt']],
}
/** Minden fára, bokorra: trágyázás, fatányér, őszi munkák */
export const FRUIT_COMMON: TreeTask[] = [
  ['03-10', 'feed', 'tavaszi nitrogén a korona alá: fiatal fa 20–30 g N, termő fa 60–100 g N (pl. 0,15–0,2 kg, illetve 0,4–0,6 kg NPK 15-15-15)'],
  ['03-20', 'soil', 'fatányér gyomlálása, lazítása, mulcsozás'],
  ['10-25', 'feed', 'őszi trágyázás a korona alá: 10–20 kg érett istállótrágya vagy foszfor–kálium műtrágya (pl. 0,3–0,5 kg NPK 10-10-20)'],
  ['11-15', 'tree', 'őszi lemosó permetezés lombhullás után; lehullott lomb és fán maradt múmiák eltávolítása'],
]
export const FRUIT_TRUNK: TreeTask = ['12-01', 'tree', 'törzs meszelése a fagyrepedés ellen, vadvédelem ellenőrzése']

// ---------- Trágyák (hatóanyag-tartalom %, közelítő) ----------
export interface Fert { name: string; n: number; p: number; k: number; unit: 'g' | 'kg'; organic: boolean }
export const FERTS: Record<string, Fert> = {
  komposzt: { name: 'Érett komposzt', n: 0.5, p: 0.3, k: 0.5, unit: 'kg', organic: true },
  marhatragya: { name: 'Érett marhatrágya (istállótrágya)', n: 0.5, p: 0.25, k: 0.6, unit: 'kg', organic: true },
  lotragya: { name: 'Lótrágya', n: 0.6, p: 0.3, k: 0.5, unit: 'kg', organic: true },
  marhagran: { name: 'Szárított marhatrágya-granulátum', n: 2, p: 1.5, k: 2.5, unit: 'kg', organic: true },
  baromfi: { name: 'Szárított baromfitrágya (pellet)', n: 4, p: 3, k: 2, unit: 'kg', organic: true },
  giliszta: { name: 'Gilisztahumusz', n: 1.5, p: 1, k: 1, unit: 'kg', organic: true },
  fahamu: { name: 'Fahamu', n: 0, p: 2, k: 6, unit: 'g', organic: true },
  npk151515: { name: 'NPK 15-15-15', n: 15, p: 15, k: 15, unit: 'g', organic: false },
  npk101020: { name: 'NPK 10-10-20 (káliumhangsúlyos)', n: 10, p: 10, k: 20, unit: 'g', organic: false },
  npk2058: { name: 'NPK 20-5-8 (gyeptrágya)', n: 20, p: 5, k: 8, unit: 'g', organic: false },
  petiso: { name: 'Pétisó (mészammon-salétrom, 27% N)', n: 27, p: 0, k: 0, unit: 'g', organic: false },
  karbamid: { name: 'Karbamid (46% N)', n: 46, p: 0, k: 0, unit: 'g', organic: false },
  szuperfoszfat: { name: 'Szuperfoszfát (18% P₂O₅)', n: 0, p: 18, k: 0, unit: 'g', organic: false },
  kaliumszulfat: { name: 'Kálium-szulfát (50% K₂O)', n: 0, p: 0, k: 50, unit: 'g', organic: false },
  egyeni: { name: 'Egyéni (saját NPK-értékkel)', n: 0, p: 0, k: 0, unit: 'g', organic: false },
}
/** Éves tápanyagcél g/m²: [N, P₂O₅, K₂O] */
export const TARGET: Record<'h' | 'm' | 'l' | 'lawn', [number, number, number]> = { h: [15, 8, 20], m: [10, 6, 12], l: [5, 5, 8], lawn: [20, 5, 10] }
/** fánként, g: [N, P₂O₅, K₂O] */
export const TREE_TARGET = { young: [30, 15, 30] as [number, number, number], mature: [100, 40, 120] as [number, number, number] }

/** Fejtrágyázási időköz napban: [szabadföld, láda] */
export const FEED: Record<FeedGroup, [number, number]> = { h: [14, 8], m: [21, 14], l: [0, 28] }
export const FEED_NAME: Record<FeedGroup, string> = { h: 'erős', m: 'közepes', l: 'gyenge' }

// Budapest sokéves havi átlagai (közelítő), tartalékként, ha nincs élő adat
export const NORM = {
  p: [37, 32, 33, 42, 62, 63, 45, 56, 46, 39, 53, 43],
  et0: [0.5, 0.9, 1.7, 2.8, 3.9, 4.5, 4.8, 4.1, 2.7, 1.5, 0.7, 0.4],
  tx: [2, 5, 11, 17, 22, 25, 27, 27, 22, 16, 8, 3],
  tn: [-4, -2, 2, 6, 11, 14, 16, 15, 11, 6, 2, -2],
}

/** Becsült jellemző talaj nagyobb magyar településekre: [név, lat, lon, talaj] */
export const SOIL_TOWNS: [string, number, number, SoilKey][] = [
  ['Budapest', 47.5, 19.04, 'lsand'], ['Debrecen', 47.53, 21.63, 'lsand'], ['Szeged', 46.25, 20.15, 'cloam'],
  ['Miskolc', 48.1, 20.78, 'cloam'], ['Pécs', 46.07, 18.23, 'loam'], ['Győr', 47.68, 17.63, 'loam'],
  ['Nyíregyháza', 47.95, 21.72, 'sand'], ['Kecskemét', 46.91, 19.69, 'sand'], ['Székesfehérvár', 47.19, 18.41, 'loam'],
  ['Szombathely', 47.23, 16.62, 'cloam'], ['Szolnok', 47.17, 20.18, 'clay'], ['Tatabánya', 47.58, 18.39, 'loam'],
  ['Kaposvár', 46.36, 17.8, 'loam'], ['Érd', 47.39, 18.91, 'lsand'], ['Veszprém', 47.09, 17.91, 'loam'],
  ['Békéscsaba', 46.68, 21.09, 'cloam'], ['Zalaegerszeg', 46.84, 16.84, 'cloam'], ['Sopron', 47.68, 16.58, 'loam'],
  ['Eger', 47.9, 20.38, 'cloam'], ['Nagykanizsa', 46.45, 16.99, 'lsand'], ['Siófok', 46.9, 18.05, 'lsand'],
  ['Gödöllő', 47.6, 19.36, 'lsand'], ['Dunaújváros', 46.96, 18.94, 'loam'], ['Hódmezővásárhely', 46.42, 20.32, 'clay'],
  ['Cegléd', 47.17, 19.8, 'sand'], ['Baja', 46.18, 18.95, 'lsand'], ['Salgótarján', 48.1, 19.8, 'cloam'],
  ['Szekszárd', 46.35, 18.7, 'loam'], ['Jászberény', 47.5, 19.91, 'clay'], ['Gyöngyös', 47.78, 19.93, 'cloam'],
  ['Vác', 47.78, 19.13, 'lsand'], ['Keszthely', 46.77, 17.25, 'lsand'], ['Szentendre', 47.67, 19.07, 'loam'],
]

export const MON = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.']
export const MONL = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december']
