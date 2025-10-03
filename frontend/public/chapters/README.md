# Structure des dossiers pour les chapitres

Voici comment organiser vos chapitres pour chaque série :

## Structure recommandée :
```
public/
  chapters/
    wistoria/
      chapitre-1/
        page-001.jpg
        page-002.jpg
        page-003.jpg
        ...
      chapitre-2/
        page-001.jpg
        page-002.jpg
        ...
      chapitre-3/
        page-001.jpg
        page-002.jpg
        ...
    grand-blue/
      chapitre-120/
        page-001.jpg
        page-002.jpg
        ...
    gokurakugai/
      chapitre-45/
        page-001.jpg
        page-002.jpg
        ...
    tomodachi-game/
      chapitre-123/
        page-001.jpg
        page-002.jpg
        ...
    roshidere/
      chapitre-28/
        page-001.jpg
        page-002.jpg
        ...
```

## Instructions pour ajouter des chapitres :

1. **Créer le dossier du chapitre** :
   - Nommez le dossier `chapitre-X` où X est le numéro du chapitre
   - Exemple : `chapitre-1`, `chapitre-25`, etc.

2. **Ajouter les pages** :
   - Nommez les pages `page-001.jpg`, `page-002.jpg`, etc.
   - Utilisez toujours 3 chiffres avec des zéros (001, 002, 010, 025)
   - Formats supportés : `.jpg`, `.jpeg`, `.png`, `.webp`

3. **Mettre à jour les métadonnées** :
   - Éditez le fichier `public/data/chapters-data.json`
   - Ajoutez les informations du nouveau chapitre
   - Le système détectera automatiquement le dernier chapitre

## Exemple d'entrée dans chapters-data.json :
```json
{
  "number": 4,
  "title": "Le nouveau défi",
  "date": "2025-09-23",
  "pages": 20,
  "folder": "chapitre-4"
}
```

## Le système gère automatiquement :
- ✅ Détection du dernier chapitre publié
- ✅ Affichage du "Dernier chapitre" sur la page d'accueil
- ✅ Liste complète des chapitres sur la page série
- ✅ Navigation entre les chapitres
- ✅ Tri par ordre décroissant (plus récent en premier)