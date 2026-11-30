import { Capacitor } from '@capacitor/core';
import { TextRecognition, Script } from '@capacitor-mlkit/text-recognition';
import type { CapturedImage, OcrResult } from '@/models/Ocr';
import type { OcrStrategy } from './OcrService';

/** Google ML Kit Text Recognition v2 : sur l'appareil, hors ligne, robuste aux photos de téléphone. */
export class MlKitOcrStrategy implements OcrStrategy {
  readonly name = 'ML Kit';
  readonly available = Capacitor.isNativePlatform();

  async recognize({ nativePath }: CapturedImage): Promise<OcrResult> {
    if (!nativePath) throw new Error('ML Kit a besoin du fichier image sur l’appareil');
    const { text, blocks } = await TextRecognition.processImage({ path: nativePath, script: Script.Latin }).catch((e: Error) => {
      throw new Error(`${e.message} (${nativePath})`); // le chemin aide à diagnostiquer
    });
    return {
      text,
      blocks: blocks.map((b) => ({ text: b.text, box: b.boundingBox })),
    };
  }
}
