export interface PaletteSwatch {
  id: string;
  role: 'Fondo' | 'Superficie' | 'Texto' | 'Primario' | 'Acento';
  hex: string;
  locked: boolean;
}

export type ContrastLevel = 'AAA' | 'AA' | 'AA Large' | 'Fail';

export interface ContrastReport {
  ratio: number;
  normalLevel: ContrastLevel;
  largeLevel: ContrastLevel;
}

export function normalizeHex(input: string): string {
  const cleaned = (input ?? '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map(ch => ch + ch)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase();
  }
  return '#0D1117';
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16)
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

/** Luminancia relativa según WCAG 2.1 */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channels = [r, g, b].map(v => {
    const srgb = v / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function evaluateContrast(fgHex: string, bgHex: string): ContrastReport {
  const ratio = contrastRatio(fgHex, bgHex);
  const normalLevel: ContrastLevel =
    ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fail';
  const largeLevel: ContrastLevel =
    ratio >= 4.5 ? 'AAA' : ratio >= 3 ? 'AA Large' : 'Fail';

  return { ratio, normalLevel, largeLevel };
}

export function createDefaultPalette(): PaletteSwatch[] {
  return [
    { id: 'bg', role: 'Fondo', hex: '#0D1117', locked: false },
    { id: 'surface', role: 'Superficie', hex: '#161B22', locked: false },
    { id: 'text', role: 'Texto', hex: '#E6EDF3', locked: false },
    { id: 'primary', role: 'Primario', hex: '#2F81F7', locked: false },
    { id: 'accent', role: 'Acento', hex: '#3FB950', locked: false }
  ];
}

/** Genera una paleta armónica respetando los colores bloqueados. */
export function generateAccessiblePalette(
  current: PaletteSwatch[],
  mode: 'dark' | 'light' = 'dark'
): PaletteSwatch[] {
  const baseHue = Math.floor(Math.random() * 360);
  const complementHue = (baseHue + 150 + Math.floor(Math.random() * 60)) % 360;

  const generatedByRole: Record<PaletteSwatch['role'], string> =
    mode === 'dark'
      ? {
          Fondo: hslToHex(baseHue, 24, 7),
          Superficie: hslToHex(baseHue, 22, 13),
          Texto: hslToHex(baseHue, 18, 93),
          Primario: hslToHex(baseHue, 82, 60),
          Acento: hslToHex(complementHue, 75, 56)
        }
      : {
          Fondo: hslToHex(baseHue, 25, 97),
          Superficie: hslToHex(baseHue, 20, 92),
          Texto: hslToHex(baseHue, 30, 12),
          Primario: hslToHex(baseHue, 76, 42),
          Acento: hslToHex(complementHue, 72, 40)
        };

  return current.map(swatch =>
    swatch.locked ? swatch : { ...swatch, hex: generatedByRole[swatch.role] }
  );
}