import { z } from 'zod';
import { DeviceCategorySchema } from './device.js';
import { KnowledgeSourceSchema } from './knowledge.js';
import type { UserProfile } from './profile.js';

/**
 * Katalog najčešćih popravki. BEZ AI-ja: svaki korak, alat, upozorenje i "kada zvati majstora"
 * preveden je iz zvaničnog izvora (uputstvo ili stranica proizvođača, zvanični vodič) koji je naveden
 * u `sources`. Ne dodaji korake kojih nema u izvoru; ako izvor nešto ne kaže, polje ostaje prazno.
 */

export const CatalogCategorySchema = z.enum(['KUHINJA', 'KUPATILO', 'STRUJA', 'INTERNET', 'VES_SUDOVI', 'STAN']);
export type CatalogCategory = z.infer<typeof CatalogCategorySchema>;

export const CATALOG_CATEGORIES: Record<CatalogCategory, { name: string; icon: string; color: string }> = {
  KUHINJA: { name: 'Kuhinja', icon: '🍳', color: '#E08A00' },
  KUPATILO: { name: 'Kupatilo', icon: '🚿', color: '#208AEF' },
  STRUJA: { name: 'Struja i rasveta', icon: '💡', color: '#E9B000' },
  INTERNET: { name: 'Internet i TV', icon: '📶', color: '#8E4EC6' },
  VES_SUDOVI: { name: 'Veš i sudovi', icon: '🧺', color: '#12A594' },
  STAN: { name: 'Stan i nameštaj', icon: '🚪', color: '#8A6A4F' },
};

/** Katalog ima samo lake i srednje popravke; opasni radovi nisu u katalogu. */
export const CatalogDifficultySchema = z.enum(['LAKO', 'SREDNJE']);

export const CatalogRepairSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  category: CatalogCategorySchema,
  title: z.string().min(3),
  /** Kada se ova popravka radi (simptom), jedna rečenica. */
  summary: z.string().min(3),
  difficulty: CatalogDifficultySchema,
  /** Na koje uređaje se uputstvo odnosi, ako izvor važi samo za određenu marku/model. */
  appliesTo: z.string().optional(),
  /** Veza sa "Mojim uređajima": popravka može da se sačuva uz uređaj te vrste. */
  deviceCategory: DeviceCategorySchema.optional(),
  tools: z.array(z.string()),
  steps: z.array(z.string()).min(1),
  /** Korisni saveti iz izvora koji nisu korak (npr. QuickClean). */
  tips: z.array(z.string()),
  warnings: z.array(z.string()),
  callProIf: z.array(z.string()),
  sources: z.array(KnowledgeSourceSchema).min(1),
});
export type CatalogRepair = z.infer<typeof CatalogRepairSchema>;

const GORENJE_VES = {
  title: 'Gorenje: uputstvo za upotrebu mašine za pranje veša (PS22)',
  url: 'https://partners.gorenje.com/fts/htmlNavodila/859536sr.html',
};
const GORENJE_FRIZIDER = {
  title: 'Gorenje: uputstvo za upotrebu kombinovanog frižidera i zamrzivača',
  url: 'https://partners.gorenje.com/fts/htmlNavodila/859631sr.html',
};
const BEKO_SUDOMASINA = {
  title: 'Beko DVN05321W: uputstvo za upotrebu mašine za pranje sudova (sr-RS)',
  url: 'https://www.beko.com/content/dam/serbia-rs-aem/serbia-rs-aemProductCatalog/product-documents/7673752877-DVN05321W/sr-RS-7673752877-202208171044847-User-Manual---File-Longsr-RS.pdf',
};
const HANSGROHE_SLAVINE = {
  title: 'hansgrohe: preporuke za čišćenje slavina',
  url: 'https://www.hansgrohe.com/bath/guide/care-and-service/care-tips-for-faucets',
};
const HANSGROHE_TUS = {
  title: 'hansgrohe: uklanjanje kamenca sa tuša',
  url: 'https://www.hansgrohe.com/bath/guide/care-and-service/care-tips-for-showers',
};
const GEBERIT_ODRZAVANJE = {
  title: 'Geberit: održavanje kupatila (sifoni, slivnici i vodokotlići)',
  url: 'https://www.geberit-global.com/inspiration/stories/maintaining-your-bathroom',
};
const TPLINK_RESTART = {
  title: 'TP-Link: ruter se ne povezuje na internet (restart modema i rutera)',
  url: 'https://www.tp-link.com/za/support/faq/138',
};
const TPLINK_BEZ_INTERNETA = {
  title: 'TP-Link: ruter nema internet posle podešavanja',
  url: 'https://www.tp-link.com/sa/support/faq/1556',
};
const TPLINK_SIGNAL = {
  title: 'TP-Link: česta pitanja (slab ili nestabilan bežični signal)',
  url: 'https://tp-link.com/us/user-guides/tl-wr902ac_v3/faq',
};
const MANSFIELD_SIJALICA = {
  title: 'Mansfield District Council: Vodič 2, kako zameniti sijalicu',
  url: 'https://www.mansfield.gov.uk/downloads/file/7129/guide-2',
};
const ESF_SIJALICA = {
  title: 'Electrical Safety First: kako zameniti sijalicu',
  url: 'https://electricalsafetyfirst.org.uk/guidance/knowledge-base/questions/how-do-i-change-a-lightbulb',
};
const ABUS_NEGA = {
  title: 'ABUS: uputstvo za negu cilindra brave',
  url: 'https://c4.abus.com/uk/Guide/Keys-and-Cylinders/Instructions-for-Care',
};
const ABUS_SPREJ = {
  title: 'ABUS: sprej za održavanje cilindra brave',
  url: 'https://abus.com/uk/Consumer/Care-spray-for-lock-cylinders',
};

export const CATALOG: CatalogRepair[] = [
  // ------------------------------------------------------------------ Kuhinja
  {
    id: 'perlator-slavine',
    category: 'KUHINJA',
    title: 'Slab ili raspršen mlaz iz slavine',
    summary: 'Kamenac u perlatoru (mrežici na vrhu slavine) kvari mlaz. Perlator se skida i čisti.',
    difficulty: 'LAKO',
    appliesTo: 'Uputstvo važi za hansgrohe slavine; za druge proizvođače proverite njihovo uputstvo.',
    tools: ['Topla voda', 'Blago sredstvo za čišćenje na bazi limunske kiseline', 'Meka pamučna krpa'],
    steps: [
      'Pažljivo odvrnite perlator sa vrha slavine.',
      'Potopite ga u toplu vodu sa malo blagog sredstva na bazi limunske kiseline i ostavite oko deset minuta.',
      'Kad je mrežica čista, zavrnite perlator nazad i isperite ga pod mlazom vode.',
      'Slavinu temeljno isperite čistom vodom.',
      'Obrišite slavinu suvom, mekom pamučnom krpom.',
    ],
    tips: ['Ako perlator ima savitljive silikonske izlaze (QuickClean), kamenac možete skinuti i samim trljanjem prstom.'],
    warnings: [
      'Sredstvo za čišćenje prskajte na krpu, ne direktno na slavinu.',
      'Ne koristite abrazivna sredstva, sunđere za ribanje, četke ni krpe od mikrovlakana.',
      'Ne koristite prašak za pecivo ni sredstva sa sirćetnom, mravljom, fosfornom ili hlorovodoničnom kiselinom, natrijum-hidroksidom ili hlornom varikinom.',
    ],
    callProIf: [],
    sources: [HANSGROHE_SLAVINE],
  },
  {
    id: 'frizider-voda-na-dnu',
    category: 'KUHINJA',
    title: 'Voda curi u frižideru',
    summary: 'Najčešći uzrok je zapušen otvor za odvod vode u frižideru.',
    difficulty: 'LAKO',
    appliesTo: 'Uputstvo važi za Gorenje kombinovane frižidere; za druge marke proverite uputstvo uređaja.',
    deviceCategory: 'FRIZIDER',
    tools: ['Plastična slamčica'],
    steps: [
      'Isključite frižider iz struje.',
      'Očistite otvor za odvod vode plastičnom slamčicom.',
      'Ako se napravio debeo led, odmrznite ga ručno.',
    ],
    tips: ['Otvor za odvod vode držite stalno prohodnim.'],
    warnings: [
      'Rashladno sredstvo R600a je zapaljivo: ne oštećujte rashladni krug. Ako gas curi, provetrite prostoriju, isključite uređaj i pozovite servis.',
    ],
    callProIf: [],
    sources: [GORENJE_FRIZIDER],
  },

  // ------------------------------------------------------------------ Kupatilo
  {
    id: 'vodokotlic-stalno-pusta',
    category: 'KUPATILO',
    title: 'Vodokotlić stalno pušta vodu',
    summary:
      'Ako voda i posle puštanja stalno curi u šolju, ventil za ispiranje je verovatno zapušen prljavštinom ili kamencem.',
    difficulty: 'SREDNJE',
    appliesTo:
      'Uputstvo važi za Geberit vodokotliće. Kako se dolazi do ventila zavisi od modela (ugradni ili spoljni vodokotlić).',
    tools: ['Voda', 'Suva krpa'],
    steps: [
      'Izvadite ventil za ispiranje iz vodokotlića.',
      'Očistite ventil na više mesta vodom ili suvom krpom.',
      'Vratite ventil i pustite vodu jednom.',
    ],
    tips: ['Geberit ima video uputstva za čišćenje ugradnih (Sigma) i spoljnih vodokotlića.'],
    warnings: [
      'Pre nego što bilo šta dirate, dobro pogledajte kako je vodokotlić sklopljen.',
      'Čišćenje i skidanje kamenca unutar vodokotlića je nezgodno i obično nije potrebno: mogu da se odvoje veći komadi kamenca i sve zapuše, pa vodoinstalater mora da skida šolju.',
    ],
    callProIf: ['Ako niste sigurni, obratite se stručnjaku (vodoinstalateru).'],
    sources: [GEBERIT_ODRZAVANJE],
  },
  {
    id: 'tus-kamenac',
    category: 'KUPATILO',
    title: 'Tuš slabo pušta vodu (kamenac)',
    summary: 'Kamenac na ručnom tušu smanjuje i kvari mlaz. Tuš se skida i potapa u blago sredstvo.',
    difficulty: 'LAKO',
    appliesTo: 'Uputstvo važi za hansgrohe tuševe; za druge proizvođače proverite njihovo uputstvo.',
    tools: ['Posuda', 'Rukavice', 'Blago sredstvo na bazi limunske kiseline', 'Prirodni morski sunđer'],
    steps: [
      'Odvrnite ručni tuš sa creva i izvadite mrežicu (filter) iz navoja priključka.',
      'Potopite tuš u posudu sa blagim sredstvom na bazi limunske kiseline.',
      'Posle nekoliko minuta izvadite tuš iz rastvora.',
      'Isperite ga dobro iznutra i spolja čistom vodom, pa ga očistite prirodnim morskim sunđerom.',
      'Vratite mrežicu, čvrsto zavrnite navrtku, pustite vodu i proverite svaki režim mlaza.',
    ],
    tips: ['Ako tuš ima silikonske izlaze (QuickClean), kamenac možete skinuti trljanjem prstom dok voda teče.'],
    warnings: [
      'Ne koristite sredstva sa hlorovodoničnom, mravljom ili sirćetnom kiselinom ni hlornu varikinu: mogu ozbiljno da oštete tuš.',
      'Nikad ne mešajte sredstva za čišćenje i ne prskajte ih direktno na tuš.',
      'Ne koristite parni čistač, sunđere za ribanje ni krpe od mikrovlakana.',
      'Oštećenje od pogrešnog čišćenja nije pokriveno garancijom.',
    ],
    callProIf: [],
    sources: [HANSGROHE_TUS],
  },
  {
    id: 'odvod-sporo-otice',
    category: 'KUPATILO',
    title: 'Voda sporo otiče iz lavaboa ili tuša',
    summary: 'Kosa, sapun i prljavština zapušavaju sifon, slivnik i sito za kosu.',
    difficulty: 'LAKO',
    appliesTo: 'Preporuke proizvođača Geberit.',
    tools: ['Dugačka pinceta', 'Sredstvo sa sirćetnom ili limunskom kiselinom (za otvor preliva)'],
    steps: [
      'Lavabo: skinite sifon ispod lavaboa i očistite ga.',
      'Tuš kada ili kada: sifon ne može da se očisti bez skidanja kade, zato kosu izvucite dugačkom pincetom. Tako ne oštećujete sifon i cevi.',
      'Tuš slivnik ili kanal: izvadite sito za kosu i očistite ga.',
      'Otvor za preliv na lavabou: poprskajte u njega uobičajeno sredstvo sa sirćetnom ili limunskom kiselinom i ostavite da deluje neko vreme.',
    ],
    tips: ['Slivnik i tuš kanal povremeno temeljno očistite, jer ostaci sapuna i prljavštine mogu da ih zapuše.'],
    warnings: ['Skidanje sifona može da napravi problem: pre nego što bilo šta dirate, dobro pogledajte kako je sklopljen.'],
    callProIf: ['Ako niste sigurni, obratite se stručnjaku.'],
    sources: [GEBERIT_ODRZAVANJE],
  },

  // ------------------------------------------------------------------ Struja i rasveta
  {
    id: 'zamena-sijalice',
    category: 'STRUJA',
    title: 'Zamena sijalice',
    summary: 'Sijalica je pregorela ili treba staviti novu.',
    difficulty: 'LAKO',
    tools: ['Nova sijalica iste snage i istog tipa kao stara'],
    steps: [
      'Isključite svetlo prekidačem.',
      'Sačekajte da se sijalica ohladi.',
      'Pažljivo izvadite staru sijalicu.',
      'Postavite odgovarajuću novu sijalicu, iste snage i istog tipa kao stara.',
      'Uključite svetlo da proverite da radi.',
    ],
    tips: [],
    warnings: ['Sijalicu menjajte samo dok je svetlo isključeno.'],
    callProIf: ['Ako iz lampe varniči.', 'Ako je lampa oštećena.', 'Ako svetlo ni posle zamene ne radi.'],
    sources: [MANSFIELD_SIJALICA, ESF_SIJALICA],
  },

  // ------------------------------------------------------------------ Internet i TV
  {
    id: 'restart-rutera',
    category: 'INTERNET',
    title: 'Nema interneta: restart modema i rutera',
    summary: 'Restart modema i rutera pravilnim redosledom često vraća internet.',
    difficulty: 'LAKO',
    appliesTo: 'Uputstvo važi za TP-Link ruter povezan na poseban modem.',
    tools: [],
    steps: [
      'Isključite i modem i ruter i ostavite ih isključene jedan minut.',
      'Prvo uključite ruter i sačekajte oko dva minuta, dok lampica za napajanje ne zasvetli mirno.',
      'Zatim uključite modem i sačekajte oko dva minuta, dok mu lampice ne zasvetle mirno.',
      'Sačekajte još minut ili dva, pa proverite da li internet radi.',
    ],
    tips: ['Proverite da je kabl iz modema uključen u WAN/Internet priključak na ruteru.'],
    warnings: [],
    callProIf: ['Ako ni sam modem (bez rutera) nema internet ni posle restarta, pozovite svog internet provajdera.'],
    sources: [TPLINK_RESTART, TPLINK_BEZ_INTERNETA],
  },
  {
    id: 'slab-wifi',
    category: 'INTERNET',
    title: 'Slab ili nestabilan Wi-Fi',
    summary: 'Prepreke i drugi uređaji u blizini rutera ometaju bežični signal.',
    difficulty: 'LAKO',
    appliesTo: 'Preporuke proizvođača TP-Link.',
    tools: [],
    steps: [
      'Postavite ruter na mesto sa što manje prepreka; idealan je otvoren hodnik ili prostrana prostorija.',
      'Udaljite ruter od Bluetooth uređaja i drugih kućnih uređaja, kao što su bežični telefon, mikrotalasna i bebi alarm.',
      'U podešavanjima rutera promenite bežični kanal (wireless channel).',
    ],
    tips: [],
    warnings: [],
    callProIf: [],
    sources: [TPLINK_SIGNAL],
  },

  // ------------------------------------------------------------------ Veš i sudovi
  {
    id: 'ves-ne-izbacuje-vodu',
    category: 'VES_SUDOVI',
    title: 'Veš mašina ne izbacuje vodu',
    summary: 'U bubnju je ostala voda. Najčešće je zapušen filter pumpe ili je odvodno crevo presavijeno.',
    difficulty: 'LAKO',
    appliesTo: 'Uputstvo važi za Gorenje mašine za veš (PS22); za druge marke proverite uputstvo uređaja.',
    deviceCategory: 'VES_MASINA',
    tools: ['Plitka posuda', 'Krpa'],
    steps: [
      'Pokrenite program Centrifuga/Odvod ili izaberite samo izbacivanje vode bez centrifuge.',
      'Ako voda ne izađe, isključite mašinu iz struje i sačekajte da se voda ohladi.',
      'Ispod poklopca filtera stavite plitku posudu i krpu, jer će iscuriti voda.',
      'Polako odvrnite filter pumpe i pustite da voda iscuri.',
      'Očistite filter od dlačica i sitnih predmeta, pa ga dobro zavrnite nazad.',
      'Proverite da odvodno crevo nije presavijeno ili zapušeno.',
    ],
    tips: ['Filter pumpe čistite jednom mesečno, a češće posle pranja vune, jako prljavog ili starog veša.'],
    warnings: ['Pre svakog čišćenja isključite mašinu iz struje.', 'Kraj odvodnog creva ne sme da bude potopljen u vodu.'],
    callProIf: ['Ako se voda i dalje ne izbacuje.'],
    sources: [GORENJE_VES],
  },
  {
    id: 'sudomasina-filter',
    category: 'VES_SUDOVI',
    title: 'Sudomašina loše pere: čišćenje filtera',
    summary: 'Zapušeni ili loše postavljeni filteri su čest razlog zašto posuđe nije čisto.',
    difficulty: 'LAKO',
    appliesTo: 'Uputstvo važi za Beko mašine za sudove; za druge marke proverite uputstvo uređaja.',
    deviceCategory: 'SUDOMASINA',
    tools: ['Četka (po potrebi)'],
    steps: [
      'Isključite mašinu iz struje i zatvorite slavinu.',
      'Okrenite sklop mikrofiltera i grubog filtera u smeru suprotnom od kazaljke na satu i izvadite ga.',
      'Izvucite metalni ili plastični filter.',
      'Pritisnite dva jezička na grubom filteru i razdvojite ga.',
      'Sva tri filtera isperite pod mlazom vode, po potrebi četkom.',
      'Vratite metalni ili plastični filter, ubacite grubi filter u mikrofilter i okrenite u smeru kazaljke dok ne klikne.',
    ],
    tips: ['Filtere čistite najmanje jednom nedeljno.'],
    warnings: ['Mašinu ne koristite bez filtera.', 'Mašinu ne prskajte vodom: opasnost od strujnog udara.'],
    callProIf: ['Ako posuđe i posle toga nije čisto.'],
    sources: [BEKO_SUDOMASINA],
  },

  // ------------------------------------------------------------------ Stan i nameštaj
  {
    id: 'brava-zapinje',
    category: 'STAN',
    title: 'Ključ se teško okreće u bravi',
    summary: 'Cilindar brave treba podmazati specijalnim sprejem, a ne uljem.',
    difficulty: 'LAKO',
    appliesTo: 'Preporuke proizvođača brava ABUS.',
    tools: ['Sprej za cilindre brava bez masti (npr. ABUS PS88)', 'Krpa'],
    steps: [
      'Ušpricajte sprej u cilindar brave i ostavite ga kratko da deluje.',
      'Ako je cilindar jako prljav, prljavština će iscuriti, pa držite krpu spremnu.',
      'Ključ gurnite do kraja pre okretanja i ne okrećite ga na silu.',
    ],
    tips: [
      'Cilindar održavajte sprejem dva puta godišnje.',
      'Koristite samo neoštećen ključ.',
      'Vrata otvarajte kvakom, a ne povlačenjem okrenutog ključa.',
      'Ne ostavljajte ključ stalno u bravi, jer to opterećuje cilindar.',
    ],
    warnings: ['Ne koristite ulje ni sredstva sa grafitom: mogu da zapuše cilindar i ostave naslage.'],
    callProIf: [],
    sources: [ABUS_NEGA, ABUS_SPREJ],
  },
];

/** Popravke jedne kategorije, ili sve. */
export function catalogByCategory(category?: CatalogCategory): CatalogRepair[] {
  return category ? CATALOG.filter((r) => r.category === category) : CATALOG;
}

export function findCatalogRepair(id: string): CatalogRepair | undefined {
  return CATALOG.find((r) => r.id === id);
}

/** Pretraga po nazivu, opisu i kategoriji, bez obzira na kvačice (č, ć, š, ž, đ). */
export function searchCatalog(query: string, repairs: CatalogRepair[] = CATALOG): CatalogRepair[] {
  const fold = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'dj');
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return repairs;
  return repairs.filter((r) => {
    const text = fold([r.title, r.summary, CATALOG_CATEGORIES[r.category].name].join(' '));
    return words.every((w) => text.includes(w));
  });
}

/**
 * Isto pravilo kao u četu: početnik ne dobija teške popravke. Katalog ima samo LAKO i SREDNJE,
 * pa se ovde samo dodaje napomena početniku za srednje popravke.
 */
export function catalogAdvice(repair: CatalogRepair, profile: UserProfile): string | null {
  if (repair.difficulty === 'SREDNJE' && profile.repairExperience === 'POCETNIK') {
    return 'Ova popravka je srednje zahtevna. Ako niste sigurni u neki korak, bolje pozovite majstora.';
  }
  return null;
}

/**
 * Štikliranje koraka redom: korak može da se označi tek kad su svi pre njega označeni.
 * Poništavanje koraka poništava i sve posle njega. Vraća isti niz ako korak još nije dostupan.
 */
export function toggleStep(done: boolean[], index: number): boolean[] {
  if (done[index]) return done.map((d, i) => (i < index ? d : false));
  if (done.slice(0, index).some((d) => !d)) return done;
  return done.map((d, i) => (i === index ? true : d));
}

/** Indeks prvog neoznačenog koraka (sledeći koji može da se štiklira), ili -1 kad je sve gotovo. */
export function nextStepIndex(done: boolean[]): number {
  return done.indexOf(false);
}
