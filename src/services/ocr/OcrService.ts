import type { CapturedImage, OcrResult } from '@/models/Ocr';

/** Patron Strategy : le moteur OCR est interchangeable (ML Kit natif, Tesseract dans le navigateur ou sous Node). */
export interface OcrStrategy {
  readonly name: string;
  /** Faux si le moteur ne peut pas tourner sur la plateforme courante */
  readonly available: boolean;
  recognize(image: CapturedImage): Promise<OcrResult>;
}
