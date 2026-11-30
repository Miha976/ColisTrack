# ColiTrack — assistant de tournée pour facteur de colis

React 19 + TypeScript + Vite + Capacitor 8 (Android). Tailwind CSS 3 compilé via SCSS.

## Fonctionnalités
- **Uniquement les gros colis** : le facteur n'enregistre que ceux qu'il risque d'oublier, sans préciser de taille.
- **Ajout** par scan de l'étiquette, **image de la galerie**, ou saisie manuelle avec autocomplétion :
  scanner de documents ML Kit (détection des bords, redressement de la perspective) → OCR ML Kit v2 sur l'appareil,
  hors ligne → choix du bloc adresse par sa position → validation via l'API Géoplateforme IGN.
  Tesseract reste le moteur du navigateur et du script Node.
- **Mesure de la lecture** (Réglages → « Outils de test ») : lot de photos de la galerie, moteur ML Kit ou Tesseract,
  jugement ✓/✗ de chaque adresse, taux de réussite et rapport à copier.
- **Deux alertes sonores** :
  1. *Approche* (rayon réglable 100–800 m), son de sonnette ;
  2. *Arrivée* à **50 m**, son de cloche répété, plus insistant.
  Toutes deux fonctionnent quand Waze est au premier plan (service GPS d'arrière-plan), avec actions « Waze » et « Livré »
  dans la notification, et se réarment si l'on s'éloigne à plus de 3 × le rayon sans livrer. Bouton « Tester les alertes » dans Réglages.
- **Bâtiment / entrée** par colis et bouton **« Je suis devant »** : la position GPS réelle du point de livraison
  (précision ≤ 30 m) est appliquée aux colis du même bâtiment et mémorisée sur le téléphone pour les tournées suivantes
  (le géocodage IGN s'arrête au numéro de rue). Clé : adresse + bâtiment/entrée normalisés (« Bât. C » = « BATIMENT C »).
- **Navigation Waze** en un geste, **marquer comme livré** / annuler, liste triée par distance.

Sons : [Ion.Sound](https://github.com/IonDen/ion.sound) (licence MIT) — `door_bell` (approche) et `bell_ring` ×3 (arrivée),
dans `android/app/src/main/res/raw/`.

## Lancer
```bash
npm install
npm run dev            # navigateur (GPS au premier plan uniquement)
npm test               # tests unitaires (géo, extraction d'adresse)
npm run ocr               # texte lu par l'OCR sur les images de scripts/photos (non versionné)
npm run android        # build + sync + ouvre Android Studio
```
Prérequis Android : Android Studio, JDK 21, appareil Android 8+.

## Architecture (MVVM)
```
src/
  models/        Model : types métier (Parcel, Address, Settings)
  core/          Fonctions pures testables (Haversine, extraction d'adresse, Observable)
  services/      Accès plateforme & réseau (caméra, OCR, géocodage, GPS, notifications, Waze, stockage)
  stores/        État observable de l'application (ParcelStore, SettingsStore)
  viewmodels/    Hooks ViewModel : état dérivé + commandes, aucune logique dans les vues
  views/         Vues React (pages + composants)
  di/            Composition root + contexte d'injection
  styles/        SCSS (tokens, base, layout, composants) + directives Tailwind
```

| Patron | Où |
|---|---|
| Observer | `core/Observable.ts` + `useSyncExternalStore` |
| Repository | `services/storage/ParcelRepository.ts` |
| Adapter | `services/geocoding/IgnGeocodingAdapter.ts` (GeoJSON IGN → `Address`) |
| Strategy | `services/ocr/*` (ML Kit / Tesseract), `services/location/*` (arrière-plan natif / navigateur) |
| Facade | `services/proximity/ProximityMonitor.ts` (GPS + colis + réglages + notifications) |
| Injection de dépendances / Singleton | `di/container.ts`, `di/ServicesContext.tsx` |
| Machine à états | étapes de `useAddParcelViewModel` |

## Points d'attention
- Le géocodage a besoin d'Internet ; l'OCR ML Kit fonctionne hors ligne. Le scanner de documents est livré par Google Play services (téléchargé au 1er usage ; en attendant, repli sur l'appareil photo).
- Le plugin ML Kit embarque les modèles de 5 écritures (latin, chinois, japonais, coréen, devanagari), ce qui alourdit l'APK.
- Android 10+ : pour les alertes en arrière-plan, accepter la localisation « Toujours » / « Pendant l'utilisation » et les notifications.
- Certains constructeurs (Xiaomi, Huawei, Samsung) coupent les services d'arrière-plan : désactiver l'optimisation de batterie pour ColiTrack.
- Le son d'un canal de notification Android est figé à sa création : pour changer un son, créer un canal avec un nouvel id (`approach_v3`…).
- APK signé avec une clé de test commitée (`android/app/colitrack-debug.keystore`) pour permettre les mises à jour ; une clé privée distincte sera nécessaire pour le Play Store.
- Note Tailwind : les classes de `@layer components` doivent apparaître en toutes lettres dans le code (sinon purgées).

## Installer sur un téléphone sans ordinateur
Chaque push sur `main` lance l'action **Android APK** (onglet *Actions*), qui compile l'appli et publie
`ColiTrack.apk` dans la release **latest** (onglet *Releases*). Sur le téléphone Android :
ouvrir la release, télécharger `ColiTrack.apk`, autoriser « Installer des applis inconnues » pour le navigateur, installer.
