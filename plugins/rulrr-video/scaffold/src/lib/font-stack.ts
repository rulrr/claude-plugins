// Font faces and fallback lists, kept free of Remotion imports so tests can read them.
// Every face ships in public/fonts/<family>/ with its OFL.txt beside it, and is loaded from the
// bundle itself: renders never fetch a font from the internet (the user render lane has none).

export type FontFaceFile = {family: string; file: string; weight: string; licence: string};

export const LATIN_FAMILY = 'Poppins';
export const URDU_FAMILY = 'Noto Nastaliq Urdu';

export const FONT_FACES: FontFaceFile[] = [
  {family: LATIN_FAMILY, file: 'fonts/poppins/Poppins-Regular.ttf', weight: '400', licence: 'fonts/poppins/OFL.txt'},
  {family: LATIN_FAMILY, file: 'fonts/poppins/Poppins-SemiBold.ttf', weight: '600', licence: 'fonts/poppins/OFL.txt'},
  {family: LATIN_FAMILY, file: 'fonts/poppins/Poppins-ExtraBold.ttf', weight: '800', licence: 'fonts/poppins/OFL.txt'},
  {
    family: URDU_FAMILY,
    file: 'fonts/noto-nastaliq-urdu/NotoNastaliqUrdu-wght.ttf',
    weight: '400 700',
    licence: 'fonts/noto-nastaliq-urdu/OFL.txt',
  },
];

/** Script fallbacks after the Urdu face, for glyphs Nastaliq does not cover. */
const ARABIC_FALLBACKS = ['"Noto Naskh Arabic"', '"Noto Sans Arabic"'];

/** Roman Urdu and English lines that may carry Urdu words: Latin face first, then Urdu. */
export const mixedStack = (latinFamily = LATIN_FAMILY) =>
  [`"${latinFamily}"`, `"${URDU_FAMILY}"`, ...ARABIC_FALLBACKS, '"Noto Sans"', 'sans-serif'].join(', ');

/** Urdu-script lines that may carry Latin words (brand names, URLs): Urdu face first. */
export const urduStack = (latinFamily = LATIN_FAMILY) =>
  [`"${URDU_FAMILY}"`, ...ARABIC_FALLBACKS, `"${latinFamily}"`, 'serif'].join(', ');
