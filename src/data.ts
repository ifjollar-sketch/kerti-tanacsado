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
}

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
