/**
 * Convertit ce que renvoient les plugins natifs en URI lisible par ML Kit (InputImage.fromFilePath + Uri.parse).
 * Le plugin Camera 8 renvoie un chemin brut "/data/user/0/…/x.jpg" ; ML Kit exige un schéma (file:// ou content://).
 */
export function toNativeUri(pathOrUri: string | undefined): string | undefined {
  if (!pathOrUri) return undefined;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(pathOrUri)) return pathOrUri; // déjà une URI (file://, content://)
  if (pathOrUri.startsWith('/')) return `file://${encodeURI(pathOrUri)}`;
  return pathOrUri;
}
