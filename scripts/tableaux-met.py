#!/usr/bin/env python3
"""Ajoute au jeu Puzzle des tableaux du Metropolitan Museum of Art (Open Access, CC0).

    python3 scripts/tableaux-met.py            (Python 3 et Pillow : pip install pillow)

Source : le jeu de données public que le musée publie avec Google (gcs-public-data--met). Pour chaque œuvre, le script
VÉRIFIE deux fois qu'elle est libre (« is_public_domain » dans la liste du musée, « isOasc » dans la fiche de l'image),
prend l'image, retire son bord (cadre de la photo, papier), la réduit et complète data/catalogue-puzzles.json.
Une image déjà là n'est pas redemandée. Les 27 premiers tableaux viennent de telecharger-puzzles.mjs.
Pour en ajouter : une ligne de plus dans TABLEAUX (numéro de l'œuvre au musée, identifiant, titre, taille), relancer, puis changer de version.
"""
import base64, concurrent.futures, csv, io, json, os, re, sys, tempfile, urllib.request
from PIL import Image, ImageStat

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://storage.googleapis.com/gcs-public-data--met'
LARGEUR, HAUTEUR_MAX, QUALITE = 960, 1100, 80
P, M, G = 'petit', 'moyen', 'grand'

TABLEAUX = [
    # ---- Des sujets simples : les petits puzzles ----
    (436528, 'iris-van-gogh', 'Iris', P), (436525, 'bouquet-vase-van-gogh', 'Bouquet de fleurs dans un vase', P),
    (436530, 'lauriers-roses-van-gogh', 'Lauriers-roses', P), (436534, 'roses-van-gogh', 'Roses', P),
    (437980, 'cypres-van-gogh', 'Cyprès', P), (437106, 'printemps-arbres-fruitiers-monet', 'Printemps, arbres fruitiers en fleurs', P),
    (437122, 'meules-neige-soleil-monet', 'Meules, effet de neige et de soleil', P), (437119, 'manneporte-monet', 'La Manneporte, près d’Étretat', P),
    (437126, 'ile-aux-orties-monet', 'L’Île aux Orties, près de Vernon', P), (437128, 'parlement-londres-monet', 'Le Parlement de Londres dans le brouillard', P),
    (437105, 'vague-verte-monet', 'La Vague verte', P), (438435, 'cheval-mecanique-monet', 'Jean Monet sur son cheval mécanique', P),
    (437428, 'peches-raisins-renoir', 'Nature morte aux pêches et aux raisins', P), (437430, 'bord-de-mer-renoir', 'Au bord de la mer', P),
    (438012, 'chrysanthemes-renoir', 'Bouquet de chrysanthèmes', P), (435866, 'pommes-cezanne', 'Pommes', P),
    (435883, 'pommes-poires-cezanne', 'Nature morte aux pommes et aux poires', P), (437989, 'plat-de-pommes-cezanne', 'Plat de pommes', P),
    (435884, 'pot-tasse-pommes-cezanne', 'Nature morte au pot, à la tasse et aux pommes', P), (436963, 'fraises-manet', 'Fraises', P),
    (436947, 'en-bateau-manet', 'En bateau', P), (437317, 'pommes-pichet-pissarro', 'Nature morte aux pommes et au pichet', P),
    (437671, 'jetee-cassis-signac', 'La Jetée de Cassis', P), (459119, 'soir-concarneau-signac', 'Soir calme à Concarneau', P),
    (459118, 'plage-collioure-signac', 'La Plage de Collioure', P), (436292, 'roses-fruits-fantin-latour', 'Nature morte aux roses et aux fruits', P),
    (436293, 'fleurs-fruits-fantin-latour', 'Nature morte aux fleurs et aux fruits', P), (436294, 'nature-morte-pensees-fantin-latour', 'Nature morte aux pensées', P),
    (437985, 'pensees-fantin-latour', 'Pensées', P), (437995, 'roses-coupe-fantin-latour', 'Roses dans une coupe', P),
    (437996, 'roses-lys-fantin-latour', 'Roses et lys', P), (437997, 'asters-fruits-fantin-latour', 'Asters et fruits sur une table', P),
    (438031, 'fleurs-ete-fantin-latour', 'Fleurs d’été', P), (629928, 'pensees-pot-fantin-latour', 'Pensées en pot', P),
    (437378, 'bouquet-vase-chinois-redon', 'Bouquet dans un vase chinois', P), (437379, 'bouquet-fleurs-redon', 'Bouquet de fleurs', P),
    (437382, 'vase-fond-rose-redon', 'Vase de fleurs sur fond rose', P), (436005, 'mer-calme-courbet', 'La Mer calme', P),
    (436012, 'barque-peche-courbet', 'La Barque de pêche', P), (437999, 'theiere-fruits-gauguin', 'Nature morte à la théière et aux fruits', P),
    (437159, 'jeune-femme-tricotant-morisot', 'Jeune femme tricotant', P), (437881, 'jeune-femme-aiguiere-vermeer', 'La Jeune Femme à l’aiguière', P),
    (11036, 'fleurs-pecher-hassam', 'Fleurs de pêcher, Villiers-le-Bel', P), (15583, 'ressac-hassam', 'Le Ressac, îles de Shoals', P),
    (12446, 'jeunes-filles-herbe-sargent', 'Deux jeunes filles sur l’herbe', P), (10158, 'cervin-bierstadt', 'Lever de soleil sur le Cervin', P),
    (11051, 'colibri-pommier-heade', 'Colibri et fleurs de pommier', P), (11052, 'colibri-passiflores-heade', 'Colibri et fleurs de la passion', P),
    (10945, 'isola-bella-gifford', 'Isola Bella, sur le lac Majeur', P), (11311, 'lac-george-kensett', 'Le Lac George', P),
    (12772, 'lapins-tait', 'Lapins sur un tronc', P), (12769, 'biche-faons-tait', 'Une biche et ses deux faons', P),
    (10422, 'margot-jardin-cassatt', 'Printemps, Margot debout dans un jardin', P), (10388, 'tasse-the-cassatt', 'La Tasse de thé', P),
    (10473, 'azalee-rose-chase', 'Azalée rose, vase chinois', P), (11145, 'nouveau-champ-homer', 'Le Vétéran dans un nouveau champ', P),
    (435750, 'beaulieu-boudin', 'Beaulieu, la baie des Fourmis', P), (36490, 'fuji-rouge-hokusai', 'Le Fuji rouge', P),
    (36492, 'orage-fuji-hokusai', 'L’Orage au pied du mont Fuji', P), (36527, 'lune-ishiyama-hiroshige', 'Lune d’automne à Ishiyama', P),
    (36533, 'neige-hira-hiroshige', 'Neige du soir sur le mont Hira', P), (36534, 'voiliers-yabase-hiroshige', 'Le Retour des voiliers à Yabase', P),
    (36542, 'grues-minowa-hiroshige', 'Les Grues de Minowa', P), (37316, 'tortue-mannen-hiroshige', 'La Tortue du pont Mannen', P),
    (37096, 'erables-mama-hiroshige', 'Les Érables de Mama', P), (37093, 'feux-artifice-hiroshige', 'Feux d’artifice au pont Ryōgoku', P),
    (671456, 'chrysanthemes-caillebotte', 'Chrysanthèmes au jardin du Petit-Gennevilliers', P),
    # ---- Paysages et scènes : les puzzles moyens ----
    (437109, 'seine-vetheuil-monet', 'La Seine à Vétheuil', M), (437110, 'vue-vetheuil-monet', 'Vue de Vétheuil', M),
    (437117, 'palmiers-bordighera-monet', 'Palmiers à Bordighera', M), (437118, 'vallee-nervia-monet', 'La Vallée de la Nervia', M),
    (437129, 'palais-doges-monet', 'Le Palais des Doges vu de San Giorgio Maggiore', M), (437138, 'ile-aux-fleurs-monet', 'L’Île aux Fleurs, près de Vétheuil', M),
    (438003, 'camille-banc-monet', 'Camille Monet sur un banc de jardin', M), (438004, 'coquelicots-argenteuil-monet', 'Champs de coquelicots près d’Argenteuil', M),
    (438008, 'nympheas-monet', 'Nymphéas', M), (459107, 'maisons-zaan-monet', 'Maisons au bord de l’Achterzaan', M),
    (436526, 'premiers-pas-van-gogh', 'Premiers pas, d’après Millet', M), (436527, 'verger-fleurs-van-gogh', 'Le Verger en fleurs', M),
    (436536, 'cueillette-olives-van-gogh', 'La Cueillette des olives', M), (437998, 'oliviers-van-gogh', 'Oliviers', M),
    (437431, 'moulin-huet-renoir', 'Collines autour de la baie de Moulin Huet, à Guernesey', M), (437426, 'wargemont-renoir', 'La Côte près de Wargemont, en Normandie', M),
    (437434, 'prairie-renoir', 'Dans la prairie', M), (459112, 'jeunes-filles-piano-renoir', 'Deux jeunes filles au piano', M),
    (459109, 'plage-renoir', 'Personnages sur la plage', M), (437427, 'baie-naples-renoir', 'La Baie de Naples', M),
    (435871, 'gardanne-cezanne', 'Gardanne', M), (435872, 'golfe-marseille-cezanne', 'Le Golfe de Marseille vu de l’Estaque', M),
    (435877, 'sainte-victoire-cezanne', 'La Montagne Sainte-Victoire et le viaduc de l’Arc', M), (435868, 'joueurs-cartes-cezanne', 'Les Joueurs de cartes', M),
    (435879, 'jas-de-bouffan-cezanne', 'Le Bassin du Jas de Bouffan', M), (436965, 'famille-monet-manet', 'La Famille Monet dans son jardin d’Argenteuil', M),
    (437302, 'peniches-pontoise-pissarro', 'Péniches à Pontoise', M), (438738, 'meules-eragny-pissarro', 'Meules, le matin, à Éragny', M),
    (437307, 'peupliers-eragny-pissarro', 'Peupliers, à Éragny', M), (437680, 'pont-villeneuve-sisley', 'Le Pont de Villeneuve-la-Garenne', M),
    (437686, 'moret-hiver-sisley', 'Rue Eugène-Moussoir à Moret, l’hiver', M), (438015, 'grande-jatte-seurat', 'Temps gris à la Grande Jatte', M),
    (437097, 'meules-automne-millet', 'Les Meules, l’automne', M), (436085, 'pommiers-daubigny', 'Pommiers en fleurs', M),
    (438817, 'classe-danse-degas', 'La Classe de danse', M), (436140, 'danseuses-degas', 'Danseuses en rose et vert', M),
    (435703, 'sevrage-veaux-bonheur', 'Le Sevrage des veaux', M), (437512, 'bievre-rousseau', 'Les Bords de la Bièvre, près de Bicêtre', M),
    (436025, 'ornans-courbet', 'Vue d’Ornans', M), (436785, 'honfleur-jongkind', 'Honfleur', M),
    (459102, 'moulin-bouchardon-guillaumin', 'Le Moulin Bouchardon, à Crozant', M), (459101, 'pont-joinville-guillaumin', 'Le Pont de chemin de fer à Joinville', M),
    (437853, 'venise-turner', 'Venise, vue du porche de la Salute', M), (435840, 'salute-canaletto', 'Venise, Santa Maria della Salute', M),
    (11020, 'salute-coucher-haseltine', 'Santa Maria della Salute, au coucher du soleil', M), (10464, 'bord-de-mer-chase', 'Au bord de la mer', M),
    (11031, 'eglise-gloucester-hassam', 'L’Église de Gloucester', M), (12447, 'ombrelles-sargent', 'Deux jeunes femmes aux ombrelles', M),
    (11234, 'montclair-inness', 'Printemps en fleurs à Montclair', M), (11227, 'chenes-automne-inness', 'Chênes en automne', M),
    (10393, 'lydia-crochet-cassatt', 'Lydia au crochet dans le jardin de Marly', M), (11258, 'noel-johnson', 'Noël chez les Blodgett', M),
    (36461, 'averse-atake-hiroshige', 'Averse soudaine sur le pont d’Atake', M), (53783, 'naruto-hiroshige', 'Les Tourbillons de Naruto', M),
    (36495, 'lac-misaka-hokusai', 'Reflet du Fuji dans le lac de Misaka', M), (36498, 'lac-hakone-hokusai', 'Le Lac de Hakone', M),
    (36509, 'pin-aoyama-hokusai', 'Le Grand Pin d’Aoyama', M), (37322, 'roue-onden-hokusai', 'La Roue à eau d’Onden', M),
    (44981, 'neige-sumida-hokusai', 'Neige sur la Sumida', M), (36515, 'cerisiers-arashiyama-hiroshige', 'Cerisiers en fleurs à Arashiyama', M),
    (36937, 'neige-kanbara-hiroshige', 'Soir de neige à Kanbara', M), (37095, 'pont-taiko-hiroshige', 'Le Pont Taiko sous la neige', M),
    (36541, 'tanabata-hiroshige', 'La Fête de Tanabata', M), (45302, 'kameido-neige-hiroshige', 'Le Sanctuaire de Kameido sous la neige', M),
    # ---- Pleins de détails : les grands puzzles ----
    (437111, 'vetheuil-ete-monet', 'Vétheuil en été', G), (437136, 'regate-sainte-adresse-monet', 'Régate à Sainte-Adresse', G),
    (437131, 'chene-bodmer-monet', 'Le Chêne de Bodmer, forêt de Fontainebleau', G), (437108, 'parc-monceau-ombre-monet', 'Le Parc Monceau, à l’ombre', G),
    (437299, 'jalais-pissarro', 'La Côte du Jalais, à Pontoise', G), (437309, 'port-rouen-pissarro', 'Bateaux à vapeur dans le port de Rouen', G),
    (437308, 'matin-rouen-pissarro', 'Matin, temps couvert, à Rouen', G), (437311, 'rue-epicerie-pissarro', 'Rue de l’Épicerie, à Rouen', G),
    (437312, 'tuileries-pissarro', 'Le Jardin des Tuileries, un après-midi d’hiver', G), (437672, 'notre-dame-garde-signac', 'Notre-Dame-de-la-Garde, à Marseille', G),
    (459120, 'place-clichy-signac', 'Place de Clichy', G), (436155, 'repetition-ballet-degas', 'Répétition d’un ballet sur la scène', G),
    (435839, 'place-saint-marc-canaletto', 'La Place Saint-Marc, à Venise', G), (436601, 'rialto-guardi', 'Venise, le pont du Rialto', G),
    (435809, 'moissonneurs-bruegel', 'Les Moissonneurs', G), (435922, 'salisbury-constable', 'La Cathédrale de Salisbury', G),
    (437244, 'rome-antique-panini', 'Rome antique', G), (437245, 'rome-moderne-panini', 'Rome moderne', G),
    (11140, 'jeu-du-fouet-homer', 'Le Jeu du fouet', G), (14930, 'jardin-celia-thaxter-hassam', 'Le Jardin de Celia Thaxter', G),
    (16881, 'union-square-hassam', 'L’Hiver à Union Square', G), (10154, 'rocheuses-bierstadt', 'Les Montagnes Rocheuses', G),
    (10150, 'yosemite-bierstadt', 'La Rivière Merced, vallée de Yosemite', G), (10481, 'andes-church', 'Au cœur des Andes', G),
    (10586, 'wyoming-cropsey', 'La Vallée du Wyoming', G), (10497, 'mont-holyoke-cole', 'La Vallée vue du mont Holyoke, après l’orage', G),
    (11081, 'royaume-paix-hicks', 'Le Royaume de la paix', G), (11938, 'fleurs-fruits-roesen', 'Nature morte aux fleurs et aux fruits', G),
    (11939, 'fruits-roesen', 'Nature morte aux fruits', G), (436634, 'vase-fleurs-haverman', 'Un vase de fleurs', G),
    (11600, 'teton-moran', 'La Chaîne des Teton', G), (11804, 'central-park-prendergast', 'Central Park', G),
    (15587, 'pique-nique-prendergast', 'Pique-nique au bord de l’eau', G), (37320, 'champs-the-hokusai', 'Le Fuji vu des champs de thé de Katakura', G),
    (53786, 'pont-togetsu-hokusai', 'Le Pont Togetsu, à Arashiyama', G), (45026, 'huit-ponts-hokusai', 'Les Huit Ponts de Mikawa', G),
]

ARTISTES = {
    'Auguste Renoir': 'Pierre-Auguste Renoir', 'Canaletto (Giovanni Antonio Canal)': 'Canaletto', 'Henri Rousseau (le Douanier)': 'Le Douanier Rousseau',
    'Joseph Mallord William Turner': 'William Turner', 'Pieter Bruegel the Elder': 'Pieter Bruegel l’Ancien',
}

SANS_DATE = {435840: 'XVIIIe siècle', 436601: 'XVIIIe siècle'}  # le musée ne donne pas d'année


def date_lisible(d):
    d = re.sub(r'^.*year (?=\d{4})', '', d.strip())  # « snake year 1857 »
    d = re.sub(r'\bca\.\s*', 'vers ', d)
    d = re.sub(r'^probably ', 'probablement ', d)
    d = re.sub(r'\bafter ', 'après ', d)
    d = re.sub(r'\blate (\d{4})s', r'fin des années \1', d)
    d = re.sub(r'\bmid-(\d{4})s', r'vers le milieu des années \1', d)
    d = re.sub(r'\bor\b', 'ou', d)
    d = re.sub(r'\s*\(.*\)$', '', d)
    return re.sub(r'^(\d{4})[–-](\d{2,4})$', r'\1–\2', d).strip(' ;,')


def lire(chemin, essais=3):
    for i in range(essais):
        try:
            with urllib.request.urlopen(f'{BASE}/{chemin}', timeout=60) as r:
                return r.read()
        except OSError:
            if i == essais - 1:
                raise


def rogner(im):
    """Retire le bord de la photo (fond noir, papier, liseré) : les lignes unies ou presque noires, puis un petit rien de plus."""
    petit = im.resize((400, max(1, round(im.height * 400 / im.width)))).convert('L')
    l, h = petit.size

    def uni(boite):
        s = ImageStat.Stat(petit.crop(boite))
        return s.stddev[0] < 9 and (s.mean[0] < 45 or s.mean[0] > 205) or s.mean[0] < 24

    g = d = t = b = 0
    while g < l * 0.07 and uni((g, h // 10, g + 1, h - h // 10)): g += 1
    while d < l * 0.07 and uni((l - d - 1, h // 10, l - d, h - h // 10)): d += 1
    while t < h * 0.07 and uni((l // 10, t, l - l // 10, t + 1)): t += 1
    while b < h * 0.07 and uni((l // 10, h - b - 1, l - l // 10, h - b)): b += 1
    e, m = im.width / l, 0.013 * min(im.size)
    return im.crop((round(g * e + m), round(t * e + m), round(im.width - d * e - m), round(im.height - b * e - m)))


def jpeg(im, qualite):
    s = io.BytesIO()
    im.save(s, 'JPEG', quality=qualite, optimize=True, progressive=qualite > 60)
    return s.getvalue()


def preparer(t, fiches):
    numero, ident, titre, taille = t
    f = fiches.get(str(numero))
    if not f or f['is_public_domain'] != 'True':
        raise SystemExit(f'{numero} ({titre}) : pas dans le domaine public, refusé')
    if not json.loads(lire(f'{numero}/object.json'))[0].get('isOasc'):
        raise SystemExit(f'{numero} ({titre}) : image non libre, refusée')
    fichier = f'assets/puzzles/{ident}.jpg'
    chemin = os.path.join(RACINE, fichier)
    if not os.path.exists(chemin):
        im = Image.open(io.BytesIO(lire(f'{numero}/0.jpg')))
        im.draft('RGB', (2 * LARGEUR, 2 * LARGEUR))
        im = rogner(im.convert('RGB'))
        r = min(LARGEUR / im.width, HAUTEUR_MAX / im.height)
        im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
        with open(chemin, 'wb') as s:
            s.write(jpeg(im, QUALITE))
    im = Image.open(chemin)
    vignette = jpeg(im.resize((20, max(1, round(20 * im.height / im.width))), Image.LANCZOS), 60)
    artiste = f['artist_display_name']
    return {
        'id': ident, 'titre': titre, 'taille': taille, 'artiste': ARTISTES.get(artiste, artiste), 'date': date_lisible(f['object_date']) or SANS_DATE[numero],
        'licence': 'CC0 1.0 (domaine public)', 'source': 'The Metropolitan Museum of Art, Open Access',
        'page': f'https://www.metmuseum.org/art/collection/search/{numero}', 'fichier': fichier,
        'largeur': im.width, 'hauteur': im.height, 'vignette': 'data:image/jpeg;base64,' + base64.b64encode(vignette).decode(),
    }


def main():
    cache = os.path.join(tempfile.gettempdir(), 'met-objets.csv')  # 93 Mo : gardé d'une fois sur l'autre
    if not os.path.exists(cache):
        donnees = lire('MetObjects-public.csv')
        with open(cache, 'wb') as s:
            s.write(donnees)
    csv.field_size_limit(10 ** 9)
    voulus = {str(t[0]) for t in TABLEAUX}
    with open(cache, encoding='utf-8-sig', errors='replace', newline='') as s:
        fiches = {r['object_id']: r for r in csv.DictReader(s) if r['object_id'] in voulus}
    Image.MAX_IMAGE_PIXELS = None
    with concurrent.futures.ThreadPoolExecutor(8) as p:
        nouveaux = list(p.map(lambda t: preparer(t, fiches), TABLEAUX))
    chemin = os.path.join(RACINE, 'data/catalogue-puzzles.json')
    with open(chemin, encoding='utf-8') as s:
        catalogue = json.load(s)
    ids = {n['id'] for n in nouveaux}
    catalogue['images'] = [i for i in catalogue['images'] if i['id'] not in ids] + nouveaux
    catalogue['note'] = 'Généré par scripts/telecharger-puzzles.mjs et scripts/tableaux-met.py : ne pas modifier à la main.'
    with open(chemin, 'w', encoding='utf-8') as s:
        json.dump(catalogue, s, ensure_ascii=False, indent=2)
        s.write('\n')
    poids = sum(os.path.getsize(os.path.join(RACINE, i['fichier'])) for i in catalogue['images'])
    print(len(nouveaux), 'ajoutés ;', len(catalogue['images']), 'tableaux en tout,', poids // 1_000_000, 'Mo')


if __name__ == '__main__':
    sys.exit(main())
