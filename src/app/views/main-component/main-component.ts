import { Component, HostListener } from '@angular/core';
import {
  ContrastReport,
  createDefaultPalette,
  evaluateContrast,
  generateAccessiblePalette,
  normalizeHex,
  PaletteSwatch
} from '../../shared/interfaces/palette-engine';

type ExportFormat = 'css' | 'json';

@Component({
  selector: 'app-main-component',
  standalone: false,
  templateUrl: './main-component.html',
  styleUrl: './main-component.css'
})
export class MainComponent {
  themeMode: 'dark' | 'light' = 'dark';
  swatches: PaletteSwatch[] = createDefaultPalette();

  exportFormat: ExportFormat = 'css';
  copiedMessage = '';

  get bgHex(): string {
    return this.getHex('Fondo');
  }

  get surfaceHex(): string {
    return this.getHex('Superficie');
  }

  get textHex(): string {
    return this.getHex('Texto');
  }

  get primaryHex(): string {
    return this.getHex('Primario');
  }

  get accentHex(): string {
    return this.getHex('Acento');
  }

  get textOnBgContrast(): ContrastReport {
    return evaluateContrast(this.textHex, this.bgHex);
  }

  get textOnSurfaceContrast(): ContrastReport {
    return evaluateContrast(this.textHex, this.surfaceHex);
  }

  get primaryButtonContrast(): ContrastReport {
    const fg = this.bestReadableInk(this.primaryHex);
    return evaluateContrast(fg, this.primaryHex);
  }

  get primaryButtonInk(): string {
    return this.bestReadableInk(this.primaryHex);
  }

  get accentButtonInk(): string {
    return this.bestReadableInk(this.accentHex);
  }

  get exportedCode(): string {
    if (this.exportFormat === 'json') {
      const obj = Object.fromEntries(
        this.swatches.map(s => [s.id, s.hex])
      );
      return JSON.stringify(
        {
          mode: this.themeMode,
          palette: obj,
          contrast: {
            textOnBg: this.textOnBgContrast.ratio,
            textOnSurface: this.textOnSurfaceContrast.ratio
          }
        },
        null,
        2
      );
    }

    const lines = this.swatches.map(s => `  --color-${s.id}: ${s.hex};`);
    return `:root {\n${lines.join('\n')}\n}`;
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.code !== 'Space' || event.repeat) return;
    const target = event.target as HTMLElement | null;
    const isInput =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);
    if (isInput) return;

    event.preventDefault();
    this.regeneratePalette();
  }

  regeneratePalette(): void {
    this.swatches = generateAccessiblePalette(this.swatches, this.themeMode);
    this.copiedMessage = '';
  }

  setMode(mode: 'dark' | 'light'): void {
    this.themeMode = mode;
    this.regeneratePalette();
  }

  toggleLock(id: string): void {
    this.swatches = this.swatches.map(s =>
      s.id === id ? { ...s, locked: !s.locked } : s
    );
  }

  updateHex(id: string, rawValue: string): void {
    const normalized = normalizeHex(rawValue);
    this.swatches = this.swatches.map(s =>
      s.id === id ? { ...s, hex: normalized } : s
    );
    this.copiedMessage = '';
  }

  async copyExport(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.exportedCode);
      this.copiedMessage = `Copiado (${this.exportFormat.toUpperCase()}) al portapapeles.`;
    } catch {
      this.copiedMessage = 'No se pudo copiar automáticamente; selecciona el bloque manualmente.';
    }
  }

  private getHex(role: PaletteSwatch['role']): string {
    return this.swatches.find(s => s.role === role)?.hex ?? '#0D1117';
  }

  private bestReadableInk(bgHex: string): string {
    const onDark = evaluateContrast('#0D1117', bgHex).ratio;
    const onLight = evaluateContrast('#FFFFFF', bgHex).ratio;
    return onLight >= onDark ? '#FFFFFF' : '#0D1117';
  }
}