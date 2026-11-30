/** Image acquise (scanner, caméra ou galerie), utilisable à la fois par la WebView et par le code natif. */
export interface CapturedImage {
  /** URL affichable dans la WebView (http://localhost/_capacitor_file_…, blob: ou data:) */
  src: string;
  /** URI du fichier sur l'appareil (file://…), requise par les moteurs natifs */
  nativePath?: string;
}

export interface OcrBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface OcrBlock {
  text: string;
  box?: OcrBox;
}

export interface OcrResult {
  /** Texte complet, dans l'ordre de lecture */
  text: string;
  /** Blocs de texte (paragraphes) avec leur position ; vide si le moteur ne les fournit pas */
  blocks: OcrBlock[];
}
