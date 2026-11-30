import { Capacitor } from '@capacitor/core';
import { Camera, MediaTypeSelection, type MediaResult } from '@capacitor/camera';
import { DocumentScanner } from '@capacitor-mlkit/document-scanner';
import type { CapturedImage } from '@/models/Ocr';
import { toNativeUri } from '@/core/fileUri';

// Camera 8 renvoie dans `uri` un chemin brut sans schéma : ML Kit ne peut pas l'ouvrir tel quel
const toCaptured = (m: MediaResult): CapturedImage | null =>
  m.webPath ? { src: m.webPath, nativePath: toNativeUri(m.uri) } : null;

/**
 * Acquisition d'image. Sur Android, le scanner de documents ML Kit détecte les bords de l'étiquette
 * et redresse la perspective ; ailleurs (ou s'il est indisponible), repli sur l'appareil photo.
 */
export class ImageSourceService {
  /** Scanner l'étiquette (recommandé). Renvoie null si l'utilisateur annule. */
  async scan(): Promise<CapturedImage | null> {
    if (!(await this.scannerReady())) return this.takePhoto();
    try {
      const { scannedImages } = await DocumentScanner.scanDocument({
        pageLimit: 1,
        resultFormats: 'JPEG',
        galleryImportAllowed: true,
        scannerMode: 'FULL',
      });
      const uri = scannedImages?.[0];
      return uri ? { src: Capacitor.convertFileSrc(uri), nativePath: toNativeUri(uri) } : null;
    } catch {
      return null; // annulation
    }
  }

  async takePhoto(): Promise<CapturedImage | null> {
    try {
      return toCaptured(await Camera.takePhoto({ quality: 85, targetWidth: 2000, correctOrientation: true, saveToGallery: false }));
    } catch {
      return null;
    }
  }

  async pickFromGallery(): Promise<CapturedImage | null> {
    return (await this.pickManyFromGallery(1))[0] ?? null;
  }

  /** Sélection multiple (écran de mesure). limit = 0 : pas de limite. */
  async pickManyFromGallery(limit = 0): Promise<CapturedImage[]> {
    try {
      const { results } = await Camera.chooseFromGallery({
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: limit !== 1,
        limit,
        quality: 85,
        correctOrientation: true,
      });
      return results.map(toCaptured).filter((c): c is CapturedImage => c !== null);
    } catch {
      return [];
    }
  }

  /** Le module du scanner est livré par Google Play services : on lance son installation s'il manque. */
  private async scannerReady(): Promise<boolean> {
    if (Capacitor.getPlatform() !== 'android') return false;
    try {
      const { available } = await DocumentScanner.isGoogleDocumentScannerModuleAvailable();
      if (!available) void DocumentScanner.installGoogleDocumentScannerModule();
      return available;
    } catch {
      return false;
    }
  }
}
