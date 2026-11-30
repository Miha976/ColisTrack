import type { Worker } from 'tesseract.js';
import type { CapturedImage, OcrResult } from '@/models/Ocr';
import type { OcrStrategy } from './OcrService';

export class TesseractOcrStrategy implements OcrStrategy {
  readonly name = 'Tesseract';
  readonly available = true;
  private worker: Promise<Worker> | null = null;

  /** Chargement paresseux : le moteur et le modèle français ne sont téléchargés qu'au premier scan. */
  private getWorker(): Promise<Worker> {
    this.worker ??= import('tesseract.js').then(({ createWorker }) => createWorker('fra'));
    return this.worker;
  }

  async recognize({ src }: CapturedImage): Promise<OcrResult> {
    const worker = await this.getWorker();
    const { data } = await worker.recognize(src);
    return { text: data.text, blocks: [] }; // le texte complet suffit : l'extracteur note les lignes
  }
}
