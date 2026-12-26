/* ============================================================
   Valise — catalogue d'articles et règles de génération
   ============================================================
   Chaque article :
     id     : identifiant unique
     label  : libellé affiché
     cat    : catégorie (voir CATEGORIES)
     note   : précision facultative affichée en petit
     qty    : { per, base, perDay, cap, min }
              per   = 'trip' | 'person' | 'personBig' | 'adult'
                      | 'child' | 'baby' | 'pair' | 'room'
              base  = quantité fixe par unité
              perDay= quantité additionnelle par jour
              cap   = plafond par unité (nombre ou fonction(ctx))
     when   : conditions d'apparition (toutes doivent être vraies)
              types / seasons / climates / destinations / transports
              / accommodations / activities  -> « au moins un en commun »
              minDays / maxDays              -> bornes de durée
              needs: ['adults'|'children'|'babies'|'pet']
              custom: fonction(ctx) => booléen
   ============================================================ */

const CATEGORIES = [
  { id: 'documents',   label: 'Documents & argent',      icon: 'passport' },
  { id: 'vetements',   label: 'Vêtements',               icon: 'tshirt' },
  { id: 'chaussures',  label: 'Chaussures',              icon: 'sneaker' },
  { id: 'toilette',    label: 'Toilette & beauté',       icon: 'bottle' },
  { id: 'sante',       label: 'Santé & pharmacie',       icon: 'pill' },
  { id: 'electronique',label: 'Électronique',            icon: 'plug' },
  { id: 'bebe',        label: 'Bébé',                    icon: 'babybottle' },
  { id: 'enfants',     label: 'Enfants',                 icon: 'teddy' },
  { id: 'plage',       label: 'Plage & mer',             icon: 'parasol' },
  { id: 'montagne',    label: 'Montagne & randonnée',    icon: 'boot' },
  { id: 'neige',       label: 'Ski & neige',             icon: 'skis' },
  { id: 'camping',     label: 'Camping & bivouac',       icon: 'tent' },
  { id: 'route',       label: 'Voiture & route',         icon: 'car' },
  { id: 'cuisine',     label: 'Repas & cuisine',         icon: 'cutlery' },
  { id: 'loisirs',     label: 'Loisirs & divers',        icon: 'book' },
  { id: 'animaux',     label: 'Animaux',                 icon: 'paw' },
  { id: 'maison',      label: 'Avant de partir (maison)',icon: 'house' },
  { id: 'perso',       label: 'Mes ajouts',              icon: 'star' }
];

/* Référentiels utilisés par le formulaire ------------------------------- */

const TRIP_TYPES = [
  { id: 'mer',      label: 'Mer / plage',  icon: 'wave' },
  { id: 'montagne', label: 'Montagne',     icon: 'mountain' },
  { id: 'ville',    label: 'Ville',        icon: 'city' },
  { id: 'campagne', label: 'Campagne',     icon: 'field' },
  { id: 'roadtrip', label: 'Road trip',    icon: 'road' }
];

const SEASONS = [
  { id: 'printemps', label: 'Printemps', icon: 'plant' },
  { id: 'ete',       label: 'Été',       icon: 'sunrise' },
  { id: 'automne',   label: 'Automne',   icon: 'umbrella' },
  { id: 'hiver',     label: 'Hiver',     icon: 'beanie' }
];

const CLIMATES = [
  { id: 'chaud',    label: 'Chaud' },
  { id: 'tempere',  label: 'Tempéré' },
  { id: 'froid',    label: 'Froid' },
  { id: 'variable', label: 'Variable / pluvieux' }
];

const DESTINATIONS = [
  { id: 'france',  label: 'France' },
  { id: 'europe',  label: 'Europe (UE)' },
  { id: 'monde',   label: 'Hors Europe' }
];

const TRANSPORTS = [
  { id: 'voiture', label: 'Voiture',  icon: 'car' },
  { id: 'avion',   label: 'Avion',    icon: 'plane' },
  { id: 'train',   label: 'Train',    icon: 'train' },
  { id: 'bateau',  label: 'Bateau',   icon: 'boat' },
  { id: 'bus',     label: 'Bus',      icon: 'bus' }
];

const ACCOMMODATIONS = [
  { id: 'hotel',      label: 'Hôtel' },
  { id: 'location',   label: 'Location / gîte' },
  { id: 'famille',    label: 'Famille / amis' },
  { id: 'camping',    label: 'Camping' },
  { id: 'campingcar', label: 'Van / camping-car' },
  { id: 'auberge',    label: 'Auberge de jeunesse' }
];

const ACTIVITIES = [
  { id: 'baignade',  label: 'Baignade',        icon: 'swim' },
  { id: 'rando',     label: 'Randonnée',       icon: 'boot' },
  { id: 'ski',       label: 'Ski / snowboard', icon: 'skis' },
  { id: 'velo',      label: 'Vélo',            icon: 'bike' },
  { id: 'running',   label: 'Running / sport', icon: 'run' },
  { id: 'plongee',   label: 'Snorkeling',      icon: 'snorkel' },
  { id: 'chic',      label: 'Soirée chic',     icon: 'glass' },
  { id: 'travail',   label: 'Télétravail',     icon: 'laptop' },
  { id: 'photo',     label: 'Photo',           icon: 'camera' },
  { id: 'festival',  label: 'Festival',        icon: 'ticket' },
  { id: 'peche',     label: 'Pêche',           icon: 'fish' }
];

const OPTIONS = [
  { id: 'laverie',  label: 'Lave-linge sur place', hint: 'réduit les quantités de vêtements' },
  { id: 'cabine',   label: 'Bagage cabine uniquement', hint: 'liquides ≤ 100 ml' },
  { id: 'animal',   label: 'Je voyage avec un animal' },
  { id: 'conduite', label: 'Je conduirai sur place' },
  { id: 'allaitement', label: 'Allaitement' }
];

/* Aides de plafonnement des vêtements ------------------------------------ */
const capVet = (c) => (c.options.cabine ? 4 : c.options.laverie ? 6 : 10);
const capSousVet = (c) => (c.options.laverie ? 7 : 12);

/* ============================================================
   CATALOGUE
   ============================================================ */
const ITEMS = [

  /* --- Documents & argent ------------------------------------------- */
  { id: 'cni', label: "Carte d'identité", cat: 'documents', qty: { per: 'personBig' } },
  { id: 'passeport', label: 'Passeport', cat: 'documents', note: 'valide 6 mois après le retour',
    qty: { per: 'person' }, when: { destinations: ['monde'] } },
  { id: 'visa', label: 'Visa / autorisation de voyage', cat: 'documents',
    when: { destinations: ['monde'] } },
  { id: 'carte-vitale', label: 'Carte Vitale', cat: 'documents', when: { destinations: ['france'] } },
  { id: 'ceam', label: 'Carte européenne d’assurance maladie', cat: 'documents',
    qty: { per: 'person' }, when: { destinations: ['europe'] } },
  { id: 'assurance-voyage', label: 'Attestation d’assurance voyage', cat: 'documents',
    when: { destinations: ['europe', 'monde'] } },
  { id: 'billets', label: 'Billets / réservations', cat: 'documents', note: 'papier + copie hors ligne' },
  { id: 'resa-hebergement', label: 'Confirmation d’hébergement', cat: 'documents',
    when: { accommodations: ['hotel', 'location', 'camping', 'auberge'] } },
  { id: 'permis', label: 'Permis de conduire', cat: 'documents', when: { needs: ['conduite'] } },
  { id: 'permis-intl', label: 'Permis international', cat: 'documents',
    when: { destinations: ['monde'], needs: ['conduite'] } },
  { id: 'carte-grise', label: 'Carte grise & assurance du véhicule', cat: 'documents',
    when: { transports: ['voiture'] } },
  { id: 'cb', label: 'Carte bancaire', cat: 'documents', qty: { per: 'adult' } },
  { id: 'cb-secours', label: 'Deuxième moyen de paiement', cat: 'documents', note: 'rangé séparément' },
  { id: 'especes', label: 'Espèces', cat: 'documents' },
  { id: 'devises', label: 'Devises locales', cat: 'documents', when: { destinations: ['monde'] } },
  { id: 'copies', label: 'Copies numériques des papiers', cat: 'documents', note: 'cloud + e-mail à soi-même',
    when: { destinations: ['europe', 'monde'] } },
  { id: 'contacts-urgence', label: 'Numéros d’urgence & contacts', cat: 'documents' },
  { id: 'livret-famille', label: 'Livret de famille / autorisation de sortie', cat: 'documents',
    when: { destinations: ['europe', 'monde'], needs: ['children'] } },
  { id: 'carte-fidelite', label: 'Cartes de réduction / fidélité', cat: 'documents',
    when: { transports: ['train'] } },

  /* --- Vêtements ------------------------------------------------------ */
  { id: 'tshirt', label: 'T-shirts / hauts', cat: 'vetements',
    qty: { per: 'personBig', perDay: 1, base: 1, cap: capVet } },
  { id: 'sous-vetements', label: 'Sous-vêtements', cat: 'vetements',
    qty: { per: 'personBig', perDay: 1, base: 1, cap: capSousVet } },
  { id: 'chaussettes', label: 'Chaussettes', cat: 'vetements',
    qty: { per: 'personBig', perDay: 1, base: 1, cap: capSousVet },
    when: { custom: (c) => c.climate !== 'chaud' || !c.types.includes('mer') || c.days > 2 } },
  { id: 'pantalon', label: 'Pantalons', cat: 'vetements',
    qty: { per: 'personBig', perDay: 0.25, base: 1, cap: 4 },
    when: { climates: ['tempere', 'froid', 'variable'] } },
  { id: 'jean', label: 'Jean', cat: 'vetements', qty: { per: 'personBig' } },
  { id: 'short', label: 'Shorts', cat: 'vetements',
    qty: { per: 'personBig', perDay: 0.34, base: 1, cap: 4 },
    when: { climates: ['chaud', 'tempere'] } },
  { id: 'robe', label: 'Robes / jupes', cat: 'vetements',
    qty: { per: 'personBig', perDay: 0.25, base: 1, cap: 3 },
    when: { climates: ['chaud', 'tempere'] } },
  { id: 'pull', label: 'Pull / sweat', cat: 'vetements',
    qty: { per: 'personBig', base: 1, perDay: 0.15, cap: 3 } },
  { id: 'polaire', label: 'Polaire', cat: 'vetements', qty: { per: 'personBig' },
    when: { climates: ['froid'], types: ['montagne'] } },
  { id: 'veste-legere', label: 'Veste légère', cat: 'vetements', qty: { per: 'personBig' },
    when: { climates: ['chaud', 'tempere', 'variable'] } },
  { id: 'manteau', label: 'Manteau chaud', cat: 'vetements', qty: { per: 'person' },
    when: { climates: ['froid'] } },
  { id: 'impermeable', label: 'Coupe-vent imperméable', cat: 'vetements', qty: { per: 'person' },
    when: { climates: ['froid', 'variable'], types: ['montagne', 'campagne', 'roadtrip'] } },
  { id: 'pyjama', label: 'Pyjama', cat: 'vetements',
    qty: { per: 'personBig', base: 1, perDay: 0.15, cap: 3 } },
  { id: 'tenue-sport', label: 'Tenue de sport', cat: 'vetements',
    qty: { per: 'personBig', base: 1, perDay: 0.2, cap: 3 },
    when: { activities: ['running', 'velo', 'rando'] } },
  { id: 'tenue-chic', label: 'Tenue habillée', cat: 'vetements', qty: { per: 'personBig' },
    when: { activities: ['chic'] } },
  { id: 'ceinture', label: 'Ceinture', cat: 'vetements', qty: { per: 'adult' } },
  { id: 'echarpe', label: 'Écharpe / bonnet / gants', cat: 'vetements', qty: { per: 'person' },
    when: { climates: ['froid'] } },
  { id: 'casquette', label: 'Casquette / chapeau', cat: 'vetements', qty: { per: 'person' },
    when: { climates: ['chaud', 'tempere'] } },
  { id: 'lunettes-soleil', label: 'Lunettes de soleil', cat: 'vetements', qty: { per: 'personBig' },
    when: { climates: ['chaud', 'tempere'], seasons: ['printemps', 'ete', 'hiver'] } },
  { id: 'thermique', label: 'Sous-vêtements thermiques', cat: 'vetements',
    qty: { per: 'person', base: 1, perDay: 0.2, cap: 3 },
    when: { all: true, climates: ['froid'], activities: ['ski', 'rando'] } },
  { id: 'sac-linge-sale', label: 'Sac à linge sale', cat: 'vetements' },

  /* --- Chaussures ------------------------------------------------------ */
  { id: 'baskets', label: 'Baskets confortables', cat: 'chaussures', qty: { per: 'person' } },
  { id: 'tongs', label: 'Tongs / claquettes', cat: 'chaussures', qty: { per: 'personBig' },
    when: { types: ['mer'], activities: ['baignade'], accommodations: ['camping', 'auberge'] } },
  { id: 'sandales', label: 'Sandales', cat: 'chaussures', qty: { per: 'person' },
    when: { climates: ['chaud'] } },
  { id: 'chaussures-rando', label: 'Chaussures de randonnée', cat: 'chaussures', qty: { per: 'personBig' },
    when: { activities: ['rando'] } },
  { id: 'chaussures-ville', label: 'Chaussures de ville', cat: 'chaussures', qty: { per: 'personBig' },
    when: { activities: ['chic'], types: ['ville'] } },
  { id: 'apres-ski', label: 'Après-ski / bottes fourrées', cat: 'chaussures', qty: { per: 'person' },
    when: { activities: ['ski'] } },
  { id: 'chaussons', label: 'Chaussons', cat: 'chaussures', qty: { per: 'person' },
    when: { accommodations: ['location', 'famille', 'campingcar'], climates: ['froid', 'variable'] } },

  /* --- Toilette & beauté ---------------------------------------------- */
  { id: 'brosse-dents', label: 'Brosse à dents', cat: 'toilette', qty: { per: 'personBig' } },
  { id: 'dentifrice', label: 'Dentifrice', cat: 'toilette' },
  { id: 'gel-douche', label: 'Gel douche / savon', cat: 'toilette' },
  { id: 'shampoing', label: 'Shampoing', cat: 'toilette' },
  { id: 'deodorant', label: 'Déodorant', cat: 'toilette', qty: { per: 'adult' } },
  { id: 'brosse-cheveux', label: 'Brosse à cheveux', cat: 'toilette' },
  { id: 'rasoir', label: 'Rasoir / nécessaire de rasage', cat: 'toilette' },
  { id: 'creme-visage', label: 'Crème hydratante', cat: 'toilette' },
  { id: 'maquillage', label: 'Trousse de maquillage', cat: 'toilette' },
  { id: 'serviette', label: 'Serviette de toilette', cat: 'toilette', qty: { per: 'person' },
    when: { accommodations: ['camping', 'campingcar', 'auberge', 'location'] } },
  { id: 'serviette-microfibre', label: 'Serviette microfibre', cat: 'toilette', qty: { per: 'personBig' },
    when: { activities: ['rando'], accommodations: ['auberge', 'camping'] } },
  { id: 'coupe-ongles', label: 'Coupe-ongles / pince à épiler', cat: 'toilette' },
  { id: 'mouchoirs', label: 'Mouchoirs', cat: 'toilette' },
  { id: 'lingettes', label: 'Lingettes nettoyantes', cat: 'toilette',
    when: { needs: ['children'] } },
  { id: 'gel-hydro', label: 'Gel hydroalcoolique', cat: 'toilette' },
  { id: 'protections', label: 'Protections hygiéniques', cat: 'toilette' },
  { id: 'trousse-liquides', label: 'Sac transparent pour liquides', cat: 'toilette',
    note: 'flacons ≤ 100 ml, 1 L max', when: { needs: ['cabine'] } },
  { id: 'lentilles', label: 'Lentilles / produit / lunettes de vue', cat: 'toilette' },
  { id: 'seche-cheveux', label: 'Sèche-cheveux', cat: 'toilette',
    when: { accommodations: ['camping', 'campingcar', 'location'] } },

  /* --- Santé & pharmacie ----------------------------------------------- */
  { id: 'ordonnances', label: 'Ordonnances & traitements en cours', cat: 'sante',
    note: 'quantité pour toute la durée + marge' },
  { id: 'antidouleur', label: 'Paracétamol / anti-douleur', cat: 'sante' },
  { id: 'pansements', label: 'Pansements & désinfectant', cat: 'sante' },
  { id: 'anti-diarrheique', label: 'Anti-diarrhéique & sels de réhydratation', cat: 'sante',
    when: { destinations: ['monde'] } },
  { id: 'anti-moustique', label: 'Anti-moustiques', cat: 'sante',
    when: { seasons: ['printemps', 'ete'], types: ['mer', 'campagne', 'montagne'], climates: ['chaud'] } },
  { id: 'apres-piqure', label: 'Apaisant après-piqûre', cat: 'sante',
    when: { types: ['campagne', 'montagne', 'mer'] } },
  { id: 'creme-solaire', label: 'Crème solaire', cat: 'sante', note: 'indice 50 pour les enfants',
    when: { climates: ['chaud', 'tempere'], seasons: ['printemps', 'ete'], activities: ['ski', 'baignade', 'rando'] } },
  { id: 'apres-soleil', label: 'Après-soleil', cat: 'sante',
    when: { types: ['mer'], climates: ['chaud'] } },
  { id: 'stick-levres', label: 'Stick à lèvres', cat: 'sante',
    when: { climates: ['froid'], activities: ['ski', 'rando'] } },
  { id: 'mal-transports', label: 'Anti mal des transports', cat: 'sante',
    when: { transports: ['bateau', 'bus', 'voiture'], needs: ['children'] } },
  { id: 'thermometre', label: 'Thermomètre', cat: 'sante', when: { needs: ['children'] } },
  { id: 'bouchons-oreilles', label: "Bouchons d'oreilles", cat: 'sante',
    when: { accommodations: ['auberge', 'camping'], activities: ['festival'] } },
  { id: 'vaccins', label: 'Carnet de vaccination', cat: 'sante', when: { destinations: ['monde'] } },
  { id: 'couverture-survie', label: 'Couverture de survie', cat: 'sante',
    when: { activities: ['rando'], types: ['montagne'] } },

  /* --- Électronique ---------------------------------------------------- */
  { id: 'telephone', label: 'Téléphone', cat: 'electronique', qty: { per: 'adult' } },
  { id: 'chargeur-tel', label: 'Chargeur de téléphone', cat: 'electronique', qty: { per: 'adult' } },
  { id: 'batterie-externe', label: 'Batterie externe', cat: 'electronique',
    when: { activities: ['rando', 'festival'], transports: ['avion', 'train'] } },
  { id: 'ecouteurs', label: 'Écouteurs', cat: 'electronique', qty: { per: 'personBig' } },
  { id: 'adaptateur', label: 'Adaptateur de prise', cat: 'electronique',
    when: { destinations: ['monde'] } },
  { id: 'multiprise', label: 'Multiprise / chargeur multi-ports', cat: 'electronique',
    when: { custom: (c) => c.adults + c.children >= 3 } },
  { id: 'appareil-photo', label: 'Appareil photo + carte SD', cat: 'electronique',
    when: { activities: ['photo'] } },
  { id: 'ordinateur', label: 'Ordinateur portable + chargeur', cat: 'electronique',
    when: { activities: ['travail'] } },
  { id: 'liseuse', label: 'Liseuse / tablette', cat: 'electronique' },
  { id: 'gopro', label: 'Caméra d’action', cat: 'electronique',
    when: { activities: ['ski', 'plongee', 'velo'] } },
  { id: 'cartes-offline', label: 'Cartes & plans hors ligne téléchargés', cat: 'electronique' },
  { id: 'esim', label: 'Forfait itinérance / eSIM', cat: 'electronique',
    when: { destinations: ['monde'] } },
  { id: 'support-tel-voiture', label: 'Support téléphone voiture', cat: 'electronique',
    when: { transports: ['voiture'] } },

  /* --- Bébé ------------------------------------------------------------ */
  { id: 'couches', label: 'Couches', cat: 'bebe',
    qty: { per: 'baby', perDay: 6, base: 4 }, when: { needs: ['babies'] } },
  { id: 'lingettes-bebe', label: 'Lingettes bébé', cat: 'bebe',
    qty: { per: 'baby', perDay: 0.4, base: 1, cap: 5 }, when: { needs: ['babies'] } },
  { id: 'liniment', label: 'Liniment & crème de change', cat: 'bebe', when: { needs: ['babies'] } },
  { id: 'tapis-langer', label: 'Tapis à langer nomade', cat: 'bebe', when: { needs: ['babies'] } },
  { id: 'biberons', label: 'Biberons', cat: 'bebe', qty: { per: 'baby', base: 3 },
    when: { needs: ['babies'], custom: (c) => !c.options.allaitement } },
  { id: 'lait', label: 'Lait infantile', cat: 'bebe',
    qty: { per: 'baby' }, when: { needs: ['babies'], custom: (c) => !c.options.allaitement } },
  { id: 'goupillon', label: 'Goupillon & liquide vaisselle', cat: 'bebe',
    when: { needs: ['babies'], custom: (c) => !c.options.allaitement } },
  { id: 'tire-lait', label: 'Tire-lait & sachets de conservation', cat: 'bebe',
    when: { needs: ['babies', 'allaitement'] } },
  { id: 'coussin-allaitement', label: 'Coussin d’allaitement', cat: 'bebe',
    when: { needs: ['babies', 'allaitement'] } },
  { id: 'petits-pots', label: 'Petits pots / repas bébé', cat: 'bebe',
    qty: { per: 'baby', perDay: 2, cap: 14 }, when: { needs: ['babies'] } },
  { id: 'bavoirs', label: 'Bavoirs', cat: 'bebe', qty: { per: 'baby', base: 3 }, when: { needs: ['babies'] } },
  { id: 'body', label: 'Bodies', cat: 'bebe',
    qty: { per: 'baby', perDay: 2, base: 2, cap: 14 }, when: { needs: ['babies'] } },
  { id: 'pyjama-bebe', label: 'Pyjamas bébé', cat: 'bebe',
    qty: { per: 'baby', perDay: 0.5, base: 2, cap: 6 }, when: { needs: ['babies'] } },
  { id: 'gigoteuse', label: 'Gigoteuse', cat: 'bebe', qty: { per: 'baby', base: 2 }, when: { needs: ['babies'] } },
  { id: 'doudou', label: 'Doudou & tétine', cat: 'bebe', note: 'en double !',
    qty: { per: 'baby' }, when: { needs: ['babies'] } },
  { id: 'lit-parapluie', label: 'Lit parapluie', cat: 'bebe',
    when: { needs: ['babies'], accommodations: ['location', 'famille', 'camping', 'campingcar'] } },
  { id: 'poussette', label: 'Poussette', cat: 'bebe', when: { needs: ['babies'] } },
  { id: 'porte-bebe', label: 'Porte-bébé / écharpe', cat: 'bebe',
    when: { needs: ['babies'] } },
  { id: 'siege-auto', label: 'Siège auto / rehausseur', cat: 'bebe',
    when: { transports: ['voiture'], needs: ['babies'] } },
  { id: 'siege-auto-enfant', label: 'Rehausseur enfant', cat: 'enfants',
    when: { transports: ['voiture'], needs: ['children'] } },
  { id: 'chauffe-biberon', label: 'Chauffe-biberon nomade', cat: 'bebe',
    when: { needs: ['babies'], transports: ['voiture'] } },
  { id: 'moustiquaire-poussette', label: 'Moustiquaire / ombrelle poussette', cat: 'bebe',
    when: { needs: ['babies'], climates: ['chaud'] } },
  { id: 'baignoire-bebe', label: 'Nécessaire de bain bébé', cat: 'bebe',
    when: { needs: ['babies'], accommodations: ['location', 'camping', 'campingcar'] } },
  { id: 'serum-phy', label: 'Sérum physiologique & mouche-bébé', cat: 'bebe', when: { needs: ['babies'] } },
  { id: 'doliprane-bebe', label: 'Paracétamol pédiatrique', cat: 'bebe', when: { needs: ['babies'] } },

  /* --- Enfants --------------------------------------------------------- */
  { id: 'jouets', label: 'Jeux & jouets', cat: 'enfants', when: { needs: ['children'] } },
  { id: 'livres-enfant', label: 'Livres / cahiers d’activités', cat: 'enfants', when: { needs: ['children'] } },
  { id: 'jeux-voiture', label: 'Jeux pour le trajet', cat: 'enfants',
    when: { needs: ['children'], transports: ['voiture', 'train', 'avion', 'bus'] } },
  { id: 'gourde-enfant', label: 'Gourde enfant', cat: 'enfants', qty: { per: 'child' }, when: { needs: ['children'] } },
  { id: 'gouter', label: 'Goûters & encas', cat: 'enfants', when: { needs: ['children'] } },
  { id: 'brassards', label: 'Brassards / gilet de bain', cat: 'enfants',
    qty: { per: 'child' }, when: { needs: ['children'], activities: ['baignade'], types: ['mer'] } },
  { id: 'veilleuse', label: 'Veilleuse', cat: 'enfants', when: { needs: ['children'] } },
  { id: 'carnet-sante', label: 'Carnet de santé', cat: 'enfants', when: { needs: ['children', 'babies'] } },
  { id: 'casque-enfant', label: 'Casque vélo / ski enfant', cat: 'enfants',
    qty: { per: 'child' }, when: { needs: ['children'], activities: ['velo', 'ski'] } },

  /* --- Plage & mer ------------------------------------------------------ */
  { id: 'maillot', label: 'Maillots de bain', cat: 'plage',
    qty: { per: 'person', base: 1, perDay: 0.2, cap: 3 },
    when: { types: ['mer'], activities: ['baignade'] } },
  { id: 'serviette-plage', label: 'Serviette de plage', cat: 'plage', qty: { per: 'person' },
    when: { types: ['mer'], activities: ['baignade'] } },
  { id: 'paréo', label: 'Paréo', cat: 'plage', when: { types: ['mer'] } },
  { id: 'parasol', label: 'Parasol / tente anti-UV', cat: 'plage',
    when: { types: ['mer'], needs: ['children'] } },
  { id: 'jeux-plage', label: 'Jeux de plage (seau, pelle, ballon)', cat: 'plage',
    when: { types: ['mer'], needs: ['children'] } },
  { id: 'sac-etanche', label: 'Sac étanche', cat: 'plage',
    when: { types: ['mer'], activities: ['baignade', 'plongee'] } },
  { id: 'masque-tuba', label: 'Masque & tuba', cat: 'plage', qty: { per: 'personBig' },
    when: { activities: ['plongee'] } },
  { id: 'chaussons-eau', label: 'Chaussons d’eau', cat: 'plage',
    when: { types: ['mer'], activities: ['baignade'] } },
  { id: 'lycra', label: 'Lycra anti-UV', cat: 'plage',
    when: { types: ['mer'], needs: ['children'], climates: ['chaud'] } },
  { id: 'materiel-peche', label: 'Matériel de pêche & permis', cat: 'plage', when: { activities: ['peche'] } },

  /* --- Montagne & randonnée --------------------------------------------- */
  { id: 'sac-dos', label: 'Sac à dos de randonnée', cat: 'montagne',
    qty: { per: 'personBig' }, when: { activities: ['rando'] } },
  { id: 'gourde', label: "Gourde / poche à eau", cat: 'montagne', qty: { per: 'personBig' },
    when: { activities: ['rando', 'velo', 'running'], types: ['montagne', 'campagne'] } },
  { id: 'batons', label: 'Bâtons de marche', cat: 'montagne', when: { activities: ['rando'] } },
  { id: 'carte-rando', label: 'Carte IGN / topo', cat: 'montagne', when: { activities: ['rando'] } },
  { id: 'frontale', label: 'Lampe frontale', cat: 'montagne',
    when: { activities: ['rando'], accommodations: ['camping', 'campingcar'], types: ['montagne'] } },
  { id: 'barres', label: 'Barres énergétiques / fruits secs', cat: 'montagne',
    when: { activities: ['rando', 'velo', 'ski'] } },
  { id: 'sifflet', label: 'Sifflet & couteau multifonction', cat: 'montagne',
    when: { activities: ['rando'], types: ['montagne'] } },
  { id: 'jumelles', label: 'Jumelles', cat: 'montagne', when: { types: ['montagne', 'campagne'] } },
  { id: 'guetres', label: 'Guêtres', cat: 'montagne',
    when: { all: true, activities: ['rando'], climates: ['froid', 'variable'] } },

  /* --- Ski & neige ------------------------------------------------------ */
  { id: 'skis', label: 'Skis / snowboard (ou réservation location)', cat: 'neige', when: { activities: ['ski'] } },
  { id: 'casque-ski', label: 'Casque', cat: 'neige', qty: { per: 'person' }, when: { activities: ['ski'] } },
  { id: 'masque-ski', label: 'Masque de ski', cat: 'neige', qty: { per: 'person' }, when: { activities: ['ski'] } },
  { id: 'combinaison', label: 'Combinaison / veste & pantalon de ski', cat: 'neige',
    qty: { per: 'person' }, when: { activities: ['ski'] } },
  { id: 'gants-ski', label: 'Gants de ski', cat: 'neige', qty: { per: 'person' }, when: { activities: ['ski'] } },
  { id: 'chaussettes-ski', label: 'Chaussettes de ski', cat: 'neige',
    qty: { per: 'person', perDay: 0.5, base: 1, cap: 5 }, when: { activities: ['ski'] } },
  { id: 'forfait', label: 'Forfait de remontées / réservation cours', cat: 'neige', when: { activities: ['ski'] } },
  { id: 'chauffe-mains', label: 'Chauffe-mains', cat: 'neige', when: { activities: ['ski'] } },
  { id: 'chaines', label: 'Chaînes / chaussettes neige', cat: 'neige',
    when: { all: true, transports: ['voiture'], climates: ['froid'], types: ['montagne'] } },
  { id: 'luge', label: 'Luge', cat: 'neige', when: { activities: ['ski'], needs: ['children'] } },

  /* --- Camping ---------------------------------------------------------- */
  { id: 'tente', label: 'Tente + sardines + maillet', cat: 'camping', when: { accommodations: ['camping'] } },
  { id: 'sac-couchage', label: 'Sac de couchage', cat: 'camping', qty: { per: 'person' },
    when: { accommodations: ['camping', 'campingcar'] } },
  { id: 'matelas', label: 'Matelas / tapis de sol', cat: 'camping', qty: { per: 'person' },
    when: { accommodations: ['camping'] } },
  { id: 'oreiller', label: 'Oreiller gonflable', cat: 'camping', qty: { per: 'person' },
    when: { accommodations: ['camping', 'campingcar'] } },
  { id: 'rechaud', label: 'Réchaud & cartouche de gaz', cat: 'camping',
    when: { accommodations: ['camping', 'campingcar'] } },
  { id: 'lampe-camp', label: 'Lanterne / lampe de camp', cat: 'camping',
    when: { accommodations: ['camping', 'campingcar'] } },
  { id: 'table-chaises', label: 'Table & chaises pliantes', cat: 'camping',
    when: { accommodations: ['camping', 'campingcar'] } },
  { id: 'glaciere', label: 'Glacière & pains de glace', cat: 'route',
    when: { accommodations: ['camping', 'campingcar'], transports: ['voiture'] } },
  { id: 'rallonge', label: 'Rallonge électrique', cat: 'camping',
    when: { accommodations: ['camping', 'campingcar'] } },
  { id: 'sacs-poubelle', label: 'Sacs poubelle', cat: 'route',
    when: { accommodations: ['camping', 'campingcar'], transports: ['voiture'] } },
  { id: 'drap-sac', label: 'Drap de sac', cat: 'camping', qty: { per: 'personBig' },
    when: { accommodations: ['auberge'] } },
  { id: 'cadenas', label: 'Cadenas', cat: 'camping', when: { accommodations: ['auberge'] } },

  /* --- Voiture & route --------------------------------------------------- */
  { id: 'gilet-triangle', label: 'Gilet jaune & triangle', cat: 'route', when: { transports: ['voiture'] } },
  { id: 'ethylotest', label: 'Éthylotest', cat: 'route', when: { transports: ['voiture'] } },
  { id: 'vignette', label: 'Vignette / badge de péage', cat: 'route',
    when: { all: true, transports: ['voiture'], destinations: ['europe', 'monde'] } },
  { id: 'revision', label: 'Vérifier pneus, huile, lave-glace', cat: 'route', when: { transports: ['voiture'] } },
  { id: 'cable-demarrage', label: 'Câbles de démarrage', cat: 'route',
    when: { all: true, transports: ['voiture'], types: ['roadtrip'] } },
  { id: 'playlist', label: 'Playlist / podcasts téléchargés', cat: 'route',
    when: { transports: ['voiture', 'train', 'bus'] } },
  { id: 'coussin-nuque', label: 'Coussin de nuque', cat: 'route',
    when: { transports: ['avion', 'train', 'bus', 'voiture'], minDays: 1 } },
  { id: 'sac-vomi', label: 'Sacs pour le mal des transports', cat: 'route',
    when: { needs: ['children'], transports: ['voiture', 'bateau', 'bus'] } },
  { id: 'pare-soleil', label: 'Pare-soleil de vitre', cat: 'route',
    when: { all: true, transports: ['voiture'], needs: ['children'], climates: ['chaud'] } },

  /* --- Repas & cuisine ---------------------------------------------------- */
  { id: 'gourde-adulte', label: 'Gourde', cat: 'cuisine', qty: { per: 'personBig' } },
  { id: 'pique-nique', label: 'Pique-nique pour le trajet', cat: 'cuisine',
    when: { transports: ['voiture', 'train', 'bus'] } },
  { id: 'couverts', label: 'Couverts & vaisselle réutilisables', cat: 'cuisine',
    when: { accommodations: ['camping', 'campingcar'], types: ['roadtrip'] } },
  { id: 'opinel', label: 'Couteau & planche', cat: 'cuisine',
    when: { accommodations: ['camping', 'campingcar'] } },
  { id: 'cafe', label: 'Café / thé & cafetière', cat: 'cuisine',
    when: { accommodations: ['camping', 'campingcar', 'location'] } },
  { id: 'epices', label: 'Sel, poivre, huile', cat: 'cuisine',
    when: { accommodations: ['camping', 'campingcar', 'location'] } },
  { id: 'essuie-tout', label: 'Essuie-tout & éponge', cat: 'cuisine',
    when: { accommodations: ['camping', 'campingcar', 'location'] } },
  { id: 'tire-bouchon', label: 'Tire-bouchon / décapsuleur', cat: 'cuisine',
    when: { accommodations: ['camping', 'campingcar', 'location'] } },

  /* --- Loisirs & divers ---------------------------------------------------- */
  { id: 'livre', label: 'Livre / magazine', cat: 'loisirs' },
  { id: 'jeux-cartes', label: 'Jeu de cartes / jeu de société', cat: 'loisirs' },
  { id: 'carnet', label: 'Carnet & stylo', cat: 'loisirs' },
  { id: 'sac-course', label: 'Sac pliable / tote bag', cat: 'loisirs' },
  { id: 'sac-jour', label: 'Petit sac à dos pour la journée', cat: 'loisirs' },
  { id: 'parapluie', label: 'Parapluie', cat: 'loisirs', when: { climates: ['variable', 'tempere'] } },
  { id: 'cadenas-valise', label: 'Cadenas de valise', cat: 'loisirs', when: { transports: ['avion'] } },
  { id: 'etiquettes', label: 'Étiquettes bagage', cat: 'loisirs', when: { transports: ['avion', 'bus'] } },
  { id: 'balance', label: 'Peser les bagages', cat: 'loisirs', when: { transports: ['avion'] } },
  { id: 'cube-rangement', label: 'Cubes de rangement', cat: 'loisirs', when: { minDays: 5 } },
  { id: 'guide', label: 'Guide de voyage / itinéraire', cat: 'loisirs',
    when: { types: ['ville', 'roadtrip'], destinations: ['europe', 'monde'] } },
  { id: 'cache-oeil', label: 'Masque de nuit', cat: 'loisirs',
    when: { transports: ['avion', 'train'], accommodations: ['auberge', 'camping'] } },
  { id: 'billets-festival', label: 'Billets & bracelet festival', cat: 'loisirs', when: { activities: ['festival'] } },
  { id: 'cash-festival', label: 'Cash-less rechargé', cat: 'loisirs', when: { activities: ['festival'] } },

  /* --- Animaux -------------------------------------------------------------- */
  { id: 'passeport-animal', label: 'Passeport & vaccins de l’animal', cat: 'animaux', when: { needs: ['animal'] } },
  { id: 'gamelles', label: 'Gamelles pliables', cat: 'animaux', when: { needs: ['animal'] } },
  { id: 'croquettes', label: 'Nourriture', cat: 'animaux',
    qty: { per: 'trip', perDay: 1, base: 1 }, when: { needs: ['animal'] } },
  { id: 'laisse', label: 'Laisse & harnais', cat: 'animaux', when: { needs: ['animal'] } },
  { id: 'panier-animal', label: 'Panier / couverture', cat: 'animaux', when: { needs: ['animal'] } },
  { id: 'sacs-dejections', label: 'Sacs à déjections', cat: 'animaux', when: { needs: ['animal'] } },
  { id: 'antiparasitaire', label: 'Antiparasitaire', cat: 'animaux', when: { needs: ['animal'] } },

  /* --- Avant de partir (maison) --------------------------------------------- */
  { id: 'poubelles-maison', label: 'Sortir les poubelles', cat: 'maison' },
  { id: 'frigo', label: 'Vider le frigo des produits périssables', cat: 'maison', when: { minDays: 4 } },
  { id: 'plantes', label: 'Arroser / faire garder les plantes', cat: 'maison', when: { minDays: 4 } },
  { id: 'volets', label: 'Fermer volets & fenêtres', cat: 'maison' },
  { id: 'gaz-eau', label: 'Couper gaz / eau si longue absence', cat: 'maison', when: { minDays: 8 } },
  { id: 'chauffage', label: 'Baisser le chauffage / la clim', cat: 'maison' },
  { id: 'cles-voisin', label: 'Laisser un double des clés à un proche', cat: 'maison', when: { minDays: 5 } },
  { id: 'courrier', label: 'Faire suivre / relever le courrier', cat: 'maison', when: { minDays: 8 } },
  { id: 'charge-appareils', label: 'Charger tous les appareils', cat: 'maison' },
  { id: 'itineraire-partage', label: 'Partager l’itinéraire à un proche', cat: 'maison',
    when: { destinations: ['europe', 'monde'] } }
];

/* ============================================================
   Où et quand : le découpage qui rend une longue liste faisable
   ============================================================
   ZONES   : la pièce de la maison où l'on va chercher l'article.
   MOMENTS : quand on peut réellement s'en occuper.
   Chaque article hérite de la pièce de sa catégorie (CAT_ZONE) et du
   moment « veille » ; ITEM_ZONE et ITEM_MOMENT portent les exceptions.
   ============================================================ */
const ZONES = [
  { id: 'papiers',  label: 'Papiers',         where: 'bureau, sac à main',        icon: 'passport' },
  { id: 'dressing', label: 'Dressing',        where: 'armoire, commode',          icon: 'hanger' },
  { id: 'entree',   label: 'Entrée',          where: 'chaussures, manteaux',      icon: 'door' },
  { id: 'bain',     label: 'Salle de bain',   where: 'toilette, pharmacie',       icon: 'bath' },
  { id: 'salon',    label: 'Salon',           where: 'écrans, livres, jeux',      icon: 'sofa' },
  { id: 'enfants',  label: 'Coin des petits', where: 'chambre, table à langer',   icon: 'teddy' },
  { id: 'cuisine',  label: 'Cuisine',         where: 'placards, frigo',           icon: 'pot' },
  { id: 'garage',   label: 'Garage',          where: 'cave, voiture, gros matériel', icon: 'garage' },
  { id: 'divers',   label: 'Mes ajouts',      where: 'à ranger où vous voulez',   icon: 'star' },
  { id: 'maison',   label: 'Fermer la maison', where: 'dernier tour',             icon: 'key' }
];

const MOMENTS = [
  { id: 'avant',  label: 'Dans la semaine', where: 'à anticiper, acheter, réserver',  icon: 'calendar' },
  { id: 'veille', label: 'La veille',       where: 'tout ce qui peut être bouclé',    icon: 'moon' },
  { id: 'matin',  label: 'Le matin même',   where: 'ce qui sert jusqu’au départ',     icon: 'sunrise' }
];

const CAT_ZONE = {
  documents: 'papiers', vetements: 'dressing', chaussures: 'entree', toilette: 'bain', sante: 'bain',
  electronique: 'salon', bebe: 'enfants', enfants: 'enfants', plage: 'garage', montagne: 'garage',
  neige: 'garage', camping: 'garage', route: 'garage', cuisine: 'cuisine', loisirs: 'salon',
  animaux: 'cuisine', maison: 'maison', perso: 'divers'
};

const spread = (groups) => {
  const out = {};
  Object.keys(groups).forEach((k) => groups[k].split(' ').forEach((id) => { out[id] = k; }));
  return out;
};

const ITEM_ZONE = spread({
  papiers: 'vaccins carnet-sante passeport-animal billets-festival',
  dressing: 'maillot paréo lycra chaussettes-ski gants-ski combinaison chaussons tenue-sport serviette-plage',
  entree: 'veste-legere manteau impermeable echarpe casquette lunettes-soleil parapluie sac-jour sac-course laisse cadenas-valise etiquettes balance',
  bain: 'doliprane-bebe serum-phy',
  salon: 'playlist coussin-nuque jumelles carte-rando',
  enfants: 'jeux-plage',
  cuisine: 'biberons lait goupillon chauffe-biberon petits-pots gouter gourde-enfant gourde barres glaciere sacs-poubelle poubelles-maison frigo',
  garage: 'siege-auto siege-auto-enfant poussette casque-enfant panier-animal support-tel-voiture',
  maison: 'charge-appareils'
});

const ITEM_MOMENT = spread({
  avant: 'passeport visa ceam assurance-voyage resa-hebergement permis-intl carte-grise devises especes copies livret-famille vaccins ordonnances '
    + 'esim forfait skis vignette ethylotest gilet-triangle revision chaines cable-demarrage adaptateur guide etiquettes '
    + 'billets-festival cash-festival materiel-peche passeport-animal antiparasitaire courrier cles-voisin plantes carte-rando couches lait petits-pots',
  matin: 'brosse-dents dentifrice deodorant brosse-cheveux rasoir maquillage lentilles pyjama telephone chargeur-tel '
    + 'ecouteurs doudou biberons gigoteuse veilleuse pique-nique gouter gourde-adulte gourde-enfant glaciere cni cb permis ceinture '
    + 'poubelles-maison frigo volets gaz-eau chauffage itineraire-partage laisse gamelles panier-animal sac-jour'
});

/* Exposition globale (scripts classiques, pas de bundler) */
window.VALISE_DATA = {
  CATEGORIES, ITEMS, TRIP_TYPES, SEASONS, CLIMATES, DESTINATIONS,
  TRANSPORTS, ACCOMMODATIONS, ACTIVITIES, OPTIONS,
  ZONES, MOMENTS, CAT_ZONE, ITEM_ZONE, ITEM_MOMENT
};
