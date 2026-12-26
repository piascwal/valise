# Valise

Générateur de checklist de bagages : on décrit le voyage (voyageurs, durée, type,
saison, hébergement, activités…) et l'application produit la liste de ce qu'il faut
emporter, avec les quantités calculées, exportable et personnalisable.

**Aucune installation, aucun compte, aucun serveur** : c'est une page statique et
tout est enregistré dans le navigateur (`localStorage`).

## Utilisation

Ouvrir `index.html` dans un navigateur — soit directement, soit via un petit serveur :

```bash
npx http-server . -p 8080   # puis http://localhost:8080
```

Le dépôt peut aussi être publié tel quel avec **GitHub Pages**
(_Settings → Pages → Deploy from a branch → `main` / root_).

## Ce qui est pris en compte

| Critère | Détail |
| --- | --- |
| Voyageurs | adultes, enfants (2–12 ans), bébés (< 2 ans) |
| Durée | nombre de jours — pilote les quantités (t-shirts, couches, sous-vêtements…) |
| Date de départ | déduit automatiquement la saison |
| Saison / météo | automatiques ou forcées (chaud, tempéré, froid, variable) |
| Type de voyage | mer, montagne, ville, campagne, road trip (cumulables) |
| Destination | France, Europe, hors Europe (papiers, adaptateur, devises…) |
| Transport | voiture, avion, train, bateau, bus |
| Hébergement | hôtel, location, famille, camping, van, auberge |
| Activités | baignade, randonnée, ski, vélo, running, snorkeling, soirée chic, télétravail, photo, festival, pêche |
| Précisions | lave-linge sur place, bagage cabine, animal, conduite sur place, allaitement |

Le catalogue contient plus de 200 articles répartis en 18 catégories, dont une
liste **« Avant de partir »** pour la maison (poubelles, volets, plantes, courrier…).

### Préparer morceau par morceau

L'accueil montre la valise vue de dessus. Chaque cube est un morceau de la liste, sa
taille suit le nombre d'articles et il se remplit à mesure qu'on coche. La même liste
se découpe de quatre façons :

- **Pièce** (par défaut) : Papiers, Dressing, Entrée, Salle de bain, Salon, Cuisine,
  Garage… On fait une pièce, on passe à la suivante. Ce qui sert jusqu'au départ
  (brosse à dents, téléphone…) est mis à part sous « Le matin même ».
- **Personne** : une valise par voyageur, un bagage commun et la maison.
- **Moment** : dans la semaine, la veille, le matin même. L'accueil rappelle ce qu'il
  est utile de faire aujourd'hui, d'après la date de départ.
- **Thème** : vêtements, santé, électronique…

Un morceau ouvert s'affiche en **lignes**, en **vignettes** ou **un article à la fois**
(« C'est pris », « Plus tard », « Pas cette fois »). Un article qui concerne plusieurs
voyageurs tient sur une seule ligne : toucher la ligne le coche pour tout le monde,
toucher une initiale pour une seule personne. Ce qui est coché rejoint « Déjà pris ».

La loupe (ou la touche `/`) trouve, coche ou ajoute un article sans parcourir la liste.

### Calcul des quantités

Chaque article porte une règle de quantité : une base, un éventuel *par jour*, une
unité (par voyageur, par adulte, par bébé, par voyage…) et un plafond. Un lave-linge
sur place ou un bagage cabine abaisse ces plafonds, un bébé multiplie les couches par
le nombre de jours, etc.

## Personnalisation

Trois portées lors de l'ajout d'un article :

1. **Cette liste** : un ajout ponctuel.
2. **Toutes mes futures listes** : l'article revient à chaque voyage.
3. **Les voyages qui ressemblent à celui-ci** : on coche les critères à retenir (type de
   voyage, saison, météo, destination, transport, hébergement, activités, présence
   d'enfants, d'un bébé ou d'un animal).

Ces articles se gèrent dans **Menu → Mes articles habituels**.

Les prénoms se saisissent avec les voyageurs, dans « Modifier ».

### Écarter, déplacer, remettre

Glisser une ligne vers la gauche (ou passer la souris dessus) donne accès à :

- **Options** : changer la pièce ou le moment d'un article, choix retenu pour la suite ;
- **Pas cette fois** : retiré de la liste en cours seulement ;
- **Jamais** : plus proposé dans aucune liste.

Tout se récupère dans **Menu → Corbeille**, et chaque retrait s'annule depuis sa notification.

## Exports

Markdown, texte brut, CSV (tableur), JSON, impression / PDF (mise en page deux colonnes),
copie dans le presse-papier, partage natif et lien de partage (la configuration est
encodée dans l'URL, rien n'est envoyé sur un serveur). Tous suivent l'affichage
courant : découpée par personne, la liste donne une section par voyageur, prête à
imprimer et à distribuer.

Les réglages (règles, articles masqués, listes enregistrées) s'exportent et se
réimportent en JSON pour passer d'un appareil à l'autre.

## Structure

```
index.html            page unique
assets/styles.css     thème clair/sombre + feuille d'impression
assets/icons.js       jeu d'icônes dessiné pour l'application
assets/fonts/         police Archivo (licence OFL)
assets/catalog.js     catalogue d'articles, catégories, pièces, moments et référentiels
assets/engine.js      évaluation des conditions et calcul des quantités
assets/storage.js     persistance localStorage
assets/export.js      formats d'export
assets/app.js         interface
```

Aucune dépendance, aucun build : ce sont des scripts classiques chargés par la page.

## Ajouter des articles au catalogue

Dans `assets/catalog.js`, ajouter une entrée à `ITEMS` :

```js
{
  id: 'raclette',
  label: 'Appareil à raclette',
  cat: 'cuisine',
  note: 'et le fromage',
  qty: { per: 'trip', base: 1 },
  when: { all: true, types: ['montagne'], seasons: ['hiver'] }
}
```

La pièce vient de la catégorie (`CAT_ZONE`), le moment est « la veille ». Pour une
exception, ajouter l'`id` dans `ITEM_ZONE` ou `ITEM_MOMENT`, et dans `BY_ITEM`
(`assets/icons.js`) pour lui donner une icône.

- `qty.per` : `trip`, `person`, `personBig` (hors bébés), `adult`, `child`, `baby`, `pair`, `room`
- `qty` accepte `base`, `perDay`, `cap` (nombre ou fonction du contexte), `min`
- `when` : `types`, `seasons`, `climates`, `destinations`, `transports`,
  `accommodations`, `activities` (au moins un groupe correspond, ou tous si `all: true`),
  plus `minDays` / `maxDays`, `needs: ['children'|'babies'|'animal'|…]` et `custom(ctx)`,
  qui sont toujours combinés en ET.
