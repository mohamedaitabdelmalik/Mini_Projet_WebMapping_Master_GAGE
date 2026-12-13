# Mini-Projet Webmapping — Mohamed Ait Abdelmalik

Carte web interactive de la région Casablanca-Settat (Leaflet, GeoJSON, GeoServer WMS/WFS, Geoman).

## Lancer
Ouvrir `index.html` dans le navigateur (connexion internet requise pour Leaflet, Geoman, les polices et les fonds de carte).

## Ajouter une couche GeoServer (WMS ou WFS)
Onglet **Couches OGC** :
1. Choisir **WMS** (image) ou **WFS** (vecteur).
2. Saisir l'URL du serveur, par ex. `http://localhost:8080/geoserver/ows`.
3. Saisir le nom de la couche `workspace:couche` (ou cliquer sur **Lister** pour lire GetCapabilities).
4. Cliquer sur **Ajouter à la carte**.

Chaque couche a un interrupteur, un curseur d'opacité, un bouton de zoom et un bouton de suppression.
Les couches saisies sont mémorisées dans le navigateur (localStorage).

Si le chargement échoue : activer le **CORS** dans GeoServer (Tomcat : `CorsFilter` dans `webapps/geoserver/WEB-INF/web.xml`).

## Bonus GetFeatureInfo
Onglet **Outils** : activer l'interrogation puis cliquer sur la carte. Interroge les communes (GeoJSON),
les couches WFS chargées et les couches WMS visibles (vraie requête `GetFeatureInfo`).

## Structure
- `index.html` : page, présentation, liens sociaux, formulaire WMS/WFS
- `style.css` : thème « nuit cartographique »
- `script.js` : logique de la carte
- `data/` : communes et provinces (GeoJSON)
- `images/favicon/`, `favicon.ico`, `site.webmanifest` : favicon (SVG, ICO, PNG, apple-touch-icon)
- `images/fsbm-logo.png` : logo (supprimer la balise `<img>` du pied de page pour le retirer)
