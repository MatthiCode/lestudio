# Le Studio

Un jeu de salon de coiffure en 3D, tout rond et tout doux, jouable dans le navigateur (téléphone ou ordinateur).

On accueille des clients, on écoute leur demande et on les coiffe **mèche par mèche** :

- **Shampoing** : mousser, rincer, sécher.
- **Coupe** : ciseaux pour les lignes, tondeuse et sabots pour les dégradés. 13 coupes : carré, plongeant, frange, long, bol, dégradé américain, pixie, brosse, rase, mulet, afro…
- **Couleur** : mélanger les pigments pour retrouver la teinte, puis l'appliquer en entier ou sur les pointes.
- **Lissage et boucles** : passer le fer sans brûler les cheveux.

Entre deux clients : photos avant/après, album, boutique et améliorations du salon. La partie est gardée dans le navigateur.

## Lancer le jeu

Aucune installation, aucun build. Il faut seulement un petit serveur web local :

```sh
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000. Le dossier peut aussi être publié tel quel sur GitHub Pages.

## Commandes

- Toucher le sol pour se déplacer (ou flèches / ZQSD), toucher une bulle pour parler ou coiffer.
- Pendant un soin : glisser le doigt ou la souris, et tourner autour de la tête avec les boutons ou les flèches.

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `js/hair.js` | Moteur de cheveux : longueur, boucle, couleur, mousse de chaque mèche |
| `js/data.js` | Coupes, couleurs, clients, boutique : **c'est ici qu'on ajoute du contenu** |
| `js/atelier.js` | Les soins en gros plan |
| `js/game.js` | Le salon, les clients, les journées, la sauvegarde |
| `js/character.js`, `js/world.js` | Personnages et décor |
| `js/audio.js` | Musique et sons synthétisés |

Bibliothèque incluse : [Three.js](https://threejs.org) 0.180 (licence MIT, dans `vendor/`).
