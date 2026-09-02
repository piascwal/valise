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

Les règles se gèrent depuis **⭐ Mes règles** (activer, désactiver, supprimer).
Retirer un article proposé par le catalogue propose aussi de **ne plus jamais le suggérer** ;
ces articles masqués se réaffichent depuis le même écran.

## Exports

Markdown, texte brut, CSV (tableur), JSON, impression / PDF (mise en page deux colonnes),
copie dans le presse-papier, partage natif et lien de partage (la configuration est
encodée dans l'URL, rien n'est envoyé sur un serveur).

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
