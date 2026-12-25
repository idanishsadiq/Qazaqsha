export type StudioFontCategory = 'Serif' | 'Sans' | 'Display' | 'Script' | 'Mono';

export interface StudioFontSpec {
  family: string;
  category: StudioFontCategory;
  /** Valid Google Fonts CSS2 axis parameter (e.g. "wght@400;700" or "wght@400"). */
  googleParam: string;
  /** Native Cyrillic support (includes Kazakh characters or core Cyrillic coverage). */
  cyrillic: boolean;
  /** CSS fallback stack for Canvas & DOM rendering. */
  fallback: string;
  /** Default bold weight supported by the font (used for headlines/Kazakh). */
  boldWeight: number;
  /** Default regular/medium weight supported by the font (used for body/notes). */
  regularWeight: number;
}

/**
 * 7 fonts already preloaded in index.html — skip redundant dynamic <link> injection.
 */
export const BUILTIN_LOADED_FONTS = new Set<string>([
  'Cormorant Garamond',
  'DM Sans',
  'Fraunces',
  'IBM Plex Mono',
  'Manrope',
  'Noto Serif',
  'Plus Jakarta Sans',
]);

/**
 * 48 curated Google Fonts for Qazaqsha Instagram Studio.
 * Grouped across Serif (12), Sans (14), Display (10), Script (6), and Mono (6).
 */
export const STUDIO_FONTS: StudioFontSpec[] = [
  // Serif & Editorial (12)
  { family: 'Fraunces', category: 'Serif', googleParam: 'wght@500;700;800', cyrillic: false, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Cormorant Garamond', category: 'Serif', googleParam: 'wght@500;600;700', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Playfair Display', category: 'Serif', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Lora', category: 'Serif', googleParam: 'wght@500;600;700', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Merriweather', category: 'Serif', googleParam: 'wght@400;700;900', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 400 },
  { family: 'Noto Serif', category: 'Serif', googleParam: 'wght@500;600;700', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 500 },
  { family: 'EB Garamond', category: 'Serif', googleParam: 'wght@500;600;700', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Libre Baskerville', category: 'Serif', googleParam: 'wght@400;700', cyrillic: false, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 400 },
  { family: 'Spectral', category: 'Serif', googleParam: 'wght@400;600;700', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 400 },
  { family: 'PT Serif', category: 'Serif', googleParam: 'wght@400;700', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 400 },
  { family: 'Vollkorn', category: 'Serif', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Alegreya', category: 'Serif', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'Georgia, serif', boldWeight: 700, regularWeight: 500 },

  // Modern Sans (14)
  { family: 'Plus Jakarta Sans', category: 'Sans', googleParam: 'wght@500;700;800', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 500 },
  { family: 'DM Sans', category: 'Sans', googleParam: 'wght@400;500;700', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Manrope', category: 'Sans', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 500 },
  { family: 'Inter', category: 'Sans', googleParam: 'wght@400;600;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 400 },
  { family: 'Montserrat', category: 'Sans', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 500 },
  { family: 'Raleway', category: 'Sans', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 500 },
  { family: 'Poppins', category: 'Sans', googleParam: 'wght@400;600;800', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 400 },
  { family: 'Rubik', category: 'Sans', googleParam: 'wght@400;600;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 400 },
  { family: 'Nunito', category: 'Sans', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 500 },
  { family: 'Work Sans', category: 'Sans', googleParam: 'wght@400;600;800', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 400 },
  { family: 'Ubuntu', category: 'Sans', googleParam: 'wght@400;500;700', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 700, regularWeight: 400 },
  { family: 'Open Sans', category: 'Sans', googleParam: 'wght@400;600;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 400 },
  { family: 'PT Sans', category: 'Sans', googleParam: 'wght@400;700', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 700, regularWeight: 400 },
  { family: 'Exo 2', category: 'Sans', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 500 },

  // Display & Bold (10)
  { family: 'Oswald', category: 'Display', googleParam: 'wght@500;700', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Bebas Neue', category: 'Display', googleParam: 'wght@400', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Anton', category: 'Display', googleParam: 'wght@400', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Archivo Black', category: 'Display', googleParam: 'wght@400', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Syne', category: 'Display', googleParam: 'wght@600;700;800', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 600 },
  { family: 'Unbounded', category: 'Display', googleParam: 'wght@500;700;800', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 800, regularWeight: 500 },
  { family: 'Russo One', category: 'Display', googleParam: 'wght@400', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Dela Gothic One', category: 'Display', googleParam: 'wght@400', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Comfortaa', category: 'Display', googleParam: 'wght@500;700', cyrillic: true, fallback: 'system-ui, sans-serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Righteous', category: 'Display', googleParam: 'wght@400', cyrillic: false, fallback: 'system-ui, sans-serif', boldWeight: 400, regularWeight: 400 },

  // Script & Handwritten (6)
  { family: 'Caveat', category: 'Script', googleParam: 'wght@500;700', cyrillic: true, fallback: 'cursive, serif', boldWeight: 700, regularWeight: 500 },
  { family: 'Pacifico', category: 'Script', googleParam: 'wght@400', cyrillic: true, fallback: 'cursive, serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Marck Script', category: 'Script', googleParam: 'wght@400', cyrillic: true, fallback: 'cursive, serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Bad Script', category: 'Script', googleParam: 'wght@400', cyrillic: true, fallback: 'cursive, serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Lobster', category: 'Script', googleParam: 'wght@400', cyrillic: true, fallback: 'cursive, serif', boldWeight: 400, regularWeight: 400 },
  { family: 'Great Vibes', category: 'Script', googleParam: 'wght@400', cyrillic: false, fallback: 'cursive, serif', boldWeight: 400, regularWeight: 400 },

  // Mono & Technical (6)
  { family: 'IBM Plex Mono', category: 'Mono', googleParam: 'wght@400;600;700', cyrillic: true, fallback: 'monospace', boldWeight: 700, regularWeight: 400 },
  { family: 'JetBrains Mono', category: 'Mono', googleParam: 'wght@400;600;700', cyrillic: true, fallback: 'monospace', boldWeight: 700, regularWeight: 400 },
  { family: 'Space Mono', category: 'Mono', googleParam: 'wght@400;700', cyrillic: false, fallback: 'monospace', boldWeight: 700, regularWeight: 400 },
  { family: 'Roboto Mono', category: 'Mono', googleParam: 'wght@400;600;700', cyrillic: true, fallback: 'monospace', boldWeight: 700, regularWeight: 400 },
  { family: 'Fira Code', category: 'Mono', googleParam: 'wght@400;600;700', cyrillic: true, fallback: 'monospace', boldWeight: 700, regularWeight: 400 },
  { family: 'Source Code Pro', category: 'Mono', googleParam: 'wght@400;600;700', cyrillic: true, fallback: 'monospace', boldWeight: 700, regularWeight: 400 },
];

export const STUDIO_FONT_MAP = new Map<string, StudioFontSpec>(
  STUDIO_FONTS.map((f) => [f.family, f])
);

const STUDIO_FONT_CATEGORIES: StudioFontCategory[] = [
  'Serif',
  'Sans',
  'Display',
  'Script',
  'Mono',
];

export { STUDIO_FONT_CATEGORIES };

const loadedFontPromises = new Map<string, Promise<void>>();

export function getStudioFontSpec(family?: string): StudioFontSpec | undefined {
  if (!family) return undefined;
  return STUDIO_FONT_MAP.get(family);
}

/**
 * Formats a safe Canvas 2D font declaration, always quoting multi-word family names
 * and adding fallback fonts with strong Kazakh Cyrillic glyph coverage.
 */
export function formatCanvasFont(
  weight: string | number,
  sizePx: number,
  family: string,
  fallback = '"Plus Jakarta Sans", system-ui, sans-serif'
): string {
  const safeFamily = family.replace(/"/g, '').trim();
  const safeSize = Math.max(8, Math.round(sizePx));
  return `${weight} ${safeSize}px "${safeFamily}", ${fallback}`;
}

/**
 * Dynamically injects a Google Fonts stylesheet for a single font on demand and waits
 * briefly for document.fonts to make it available for Canvas rendering.
 */
export function loadStudioFont(family?: string): Promise<void> {
  if (!family || typeof document === 'undefined') return Promise.resolve();
  const cleanName = family.trim();
  if (!cleanName) return Promise.resolve();

  const existing = loadedFontPromises.get(cleanName);
  if (existing) return existing;

  const spec = STUDIO_FONT_MAP.get(cleanName);
  const promise = new Promise<void>((resolve) => {
    const finish = () => resolve();
    const timeoutId = window.setTimeout(finish, 2000);

    const waitForFace = () => {
      if (document.fonts?.load) {
        const w = spec?.boldWeight || 700;
        const r = spec?.regularWeight || 400;
        Promise.allSettled([
          document.fonts.load(`${w} 32px "${cleanName}"`),
          r !== w ? document.fonts.load(`${r} 24px "${cleanName}"`) : Promise.resolve(),
        ]).finally(() => {
          window.clearTimeout(timeoutId);
          finish();
        });
      } else {
        window.clearTimeout(timeoutId);
        finish();
      }
    };

    if (BUILTIN_LOADED_FONTS.has(cleanName)) {
      waitForFace();
      return;
    }

    const linkId = `qazaqsha-gfont-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const existingLink = document.getElementById(linkId) as HTMLLinkElement | null;
    if (existingLink) {
      waitForFace();
      return;
    }

    const googleName = encodeURIComponent(cleanName).replace(/%20/g, '+');
    const axis = spec?.googleParam || 'wght@400;700';
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.crossOrigin = 'anonymous';
    link.href = `https://fonts.googleapis.com/css2?family=${googleName}:${axis}&display=swap`;
    link.onload = () => waitForFace();
    link.onerror = () => {
      window.clearTimeout(timeoutId);
      finish();
    };
    document.head.appendChild(link);
  });

  loadedFontPromises.set(cleanName, promise);
  return promise;
}
