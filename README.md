# 🧳 Valise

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

### Deux affichages

- **Par valise** (par défaut) : une liste par voyageur — *Adulte 1*, *Enfant 1*, *Bébé 1* —
  avec les quantités **par personne**, plus un *Bagage commun* pour ce qui se partage
  (papiers, trousse à pharmacie, matériel de camping…) et une liste *Avant de partir*
  pour la maison. Chaque valise se renomme d'un clic sur son titre (« Papa », « Léa »…)
  et se coche indépendamment : cocher un t-shirt dans la valise de l'un ne le coche pas
  chez l'autre.
- **Par catégorie** : la liste complète regroupée par thème, avec les quantités
  totales pour le groupe. Une case grisée y signale un article déjà coché dans
  certaines valises seulement.

### Calcul des quantités

Chaque article porte une règle de quantité : une base, un éventuel *par jour*, une
unité (par voyageur, par adulte, par bébé, par voyage…) et un plafond. Un lave-linge
sur place ou un bagage cabine abaisse ces plafonds, un bébé multiplie les couches par
le nombre de jours, etc.

## Personnalisation

Trois portées lors de l'ajout d'un article, directement sous la checklist :

1. **Cette liste uniquement** — un ajout ponctuel.
2. **Toutes mes futures listes** — l'article apparaîtra systématiquement (badge « toujours »).
3. **Les voyages qui ressemblent à celui-ci** — on coche les critères à retenir
   (type de voyage, saison, météo, destination, transport, hébergement, activités,
   présence d'enfants / d'un bébé / d'un animal) et l'article n'apparaîtra que
   lorsque la configuration correspond (badge « règle »).

L'unité de quantité est au choix : pour le voyage, par personne, par adulte, par enfant
ou par bébé — c'est elle qui décide dans quelle valise l'article atterrit.

Les règles se gèrent depuis **⭐ Mes règles** (activer, désactiver, supprimer).

### Retirer et remettre

- **✕** retire l'article de la liste en cours seulement.
- **Glisser la ligne vers la gauche** (souris ou doigt) fait apparaître une corbeille :
  l'article est alors supprimé définitivement et ne sera plus proposé dans aucune liste.
- **🗑 Corbeille** dans la barre du haut recense les deux cas — supprimés définitivement
  et retirés de la liste en cours — et les remet en un clic. Un compteur signale
  ce qu'elle contient, et chaque suppression reste annulable depuis sa notification.

## Exports

Markdown, texte brut, CSV (tableur), JSON, impression / PDF (mise en page deux colonnes),
copie dans le presse-papier, partage natif et lien de partage (la configuration est
encodée dans l'URL, rien n'est envoyé sur un serveur). Tous suivent l'affichage
courant : en vue « par valise », on obtient une liste par voyageur, prête à imprimer
et à distribuer.

Les réglages (règles, articles masqués, listes enregistrées) s'exportent et se
réimportent en JSON pour passer d'un appareil à l'autre.

## Structure

```
index.html            page unique
assets/styles.css     thème clair/sombre + feuille d'impression
assets/catalog.js     catalogue d'articles, catégories et référentiels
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

- `qty.per` : `trip`, `person`, `personBig` (hors bébés), `adult`, `child`, `baby`, `pair`, `room`
- `qty` accepte `base`, `perDay`, `cap` (nombre ou fonction du contexte), `min`
- `when` : `types`, `seasons`, `climates`, `destinations`, `transports`,
  `accommodations`, `activities` (au moins un groupe correspond, ou tous si `all: true`),
  plus `minDays` / `maxDays`, `needs: ['children'|'babies'|'animal'|…]` et `custom(ctx)`,
  qui sont toujours combinés en ET.
