/* ==========================================================
   Mini-Projet Webmapping — Mohamed Ait Abdelmalik
   Leaflet · GeoJSON · GeoServer WMS/WFS · HUD · Geoman · GetFeatureInfo
   ========================================================== */
'use strict';

/* ---------- Palette & classes de population ---------- */
const COLORS = { ink: '#0a1128', mint: '#3ddc97', cyan: '#4cc9f0', amber: '#ffc857', rose: '#ff6b8b' };
const CLASSES = [
  { max: 5000,     color: '#16264d', label: '< 5 000' },
  { max: 10000,    color: '#1d4e89', label: '5 000 – 10 000' },
  { max: 20000,    color: '#1b8a9c', label: '10 000 – 20 000' },
  { max: 50000,    color: '#34c38f', label: '20 000 – 50 000' },
  { max: 150000,   color: '#b5e36a', label: '50 000 – 150 000' },
  { max: Infinity, color: '#ffd84d', label: '> 150 000' }
];
const colorFor = p => (CLASSES.find(c => p < c.max) || CLASSES[CLASSES.length - 1]).color;
const LAYER_COLORS = ['#ff6b8b', '#4cc9f0', '#ffc857', '#b388ff', '#3ddc97', '#ff9f6b'];

/* ---------- Utilitaires ---------- */
const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat('fr-FR');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(msg, isErr = false, ms = 2800) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; $('map').parentNode.appendChild(t); }
  t.textContent = msg; t.classList.toggle('err', isErr); t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------- Onglets ---------- */
document.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-selected', b === btn); });
  document.querySelectorAll('.pane').forEach(p => { const on = p.id === 'pane-' + btn.dataset.tab; p.hidden = !on; p.classList.toggle('on', on); });
  document.querySelector('.scroll').scrollTop = 0;
}));
const openTab = name => document.querySelector(`.tab[data-tab="${name}"]`).click();

/* ==========================================================
   1. CARTE + FONDS DE CARTE
   ========================================================== */
const map = L.map('map', { zoomControl: false }).setView([33.15, -7.75], 8);
L.control.zoom({ position: 'bottomright' }).addTo(map);
L.control.scale({ position: 'bottomright', imperial: false }).addTo(map);

const positron = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
  maxZoom: 20, subdomains: 'abcd', attribution: '&copy; OpenStreetMap &copy; <a href="https://carto.com/attributions">CARTO</a>'
});
const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);
const baseMaps = { 'OpenStreetMap': osm, 'CartoDB Positron': positron };

/* ==========================================================
   2. GEOJSON — communes + provinces, popup à 2 champs
   ========================================================== */
const baseStyle = f => ({ color: 'rgba(255,255,255,.55)', weight: 0.8, opacity: 1, fillColor: colorFor(f.properties.population), fillOpacity: 0.68 });
const layerByName = {};
let infoMode = false;

const communePopup = p => `<div class="pop"><h3>Commune</h3><dl>
    <dt>Nom</dt><dd>${esc(p.nom_fr)}</dd>
    <dt>Population</dt><dd>${nf.format(p.population)}</dd></dl></div>`;

const communesLayer = L.geoJSON(COMMUNES, {
  style: baseStyle,
  onEachFeature: (feature, layer) => {
    const p = feature.properties;
    layerByName[p.nom_fr.toLowerCase()] = layer;
    layer.on({
      mouseover: e => { e.target.setStyle({ color: '#fff', weight: 2.2 }); e.target.bringToFront(); },
      mouseout:  e => communesLayer.resetStyle(e.target),
      click: e => { if (!infoMode) L.popup({ closeButton: true }).setLatLng(e.latlng).setContent(communePopup(p)).openOn(map); }
    });
  }
}).addTo(map);

const provincesLayer = L.geoJSON(PROVINCES, {
  interactive: false,
  style: { color: COLORS.mint, weight: 2, opacity: .9, fill: false, dashArray: '7 5' }
}).addTo(map);

map.fitBounds(communesLayer.getBounds(), { padding: [20, 20] });

/* Statistiques (compteur animé) + légende + liste de recherche */
function countUp(el, to, suffix = '', decimals = 0) {
  const t0 = performance.now(), dur = 1100;
  const step = t => {
    const k = Math.min(1, (t - t0) / dur), v = to * (1 - Math.pow(1 - k, 3));
    el.textContent = v.toLocaleString('fr-FR', { maximumFractionDigits: decimals, minimumFractionDigits: decimals }) + suffix;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const totalPop = COMMUNES.features.reduce((s, f) => s + (f.properties.population || 0), 0);
countUp($('stat-communes'), COMMUNES.features.length);
countUp($('stat-provinces'), PROVINCES.features.length);
countUp($('stat-pop'), totalPop / 1e6, ' M', 2);

$('legend').innerHTML = CLASSES.map(c => `<li><i style="background:${c.color}"></i>${c.label}</li>`).join('');
$('communeList').innerHTML = COMMUNES.features
  .map(f => f.properties.nom_fr).sort((a, b) => a.localeCompare(b, 'fr'))
  .map(n => `<option value="${esc(n)}"></option>`).join('');

/* ==========================================================
   3. CONTRÔLE DES COUCHES
   ========================================================== */
const layersCtl = L.control.layers(baseMaps, {
  'Communes (GeoJSON)': communesLayer,
  'Provinces (GeoJSON)': provincesLayer
}, { collapsed: window.innerWidth < 900, position: 'topright' }).addTo(map);

/* ==========================================================
   4. LIVE HUD — coordonnées du curseur
   ========================================================== */
const hud = L.control({ position: 'bottomleft' });
hud.onAdd = () => { const d = L.DomUtil.create('div', 'hud'); d.id = 'hud'; return d; };
hud.addTo(map);
const hudEl = $('hud');
const fmt = n => n.toFixed(5);
function renderHud(latlng, label) {
  hudEl.innerHTML = `${label} <b>Lat</b> ${fmt(latlng.lat)}<span class="sep">|</span><b>Lng</b> ${fmt(latlng.lng)}<span class="sep">|</span><b>Zoom</b> ${map.getZoom()}`;
}
renderHud(map.getCenter(), 'Centre');
map.on('mousemove', e => renderHud(e.latlng, 'Curseur'));
map.on('mouseout', () => renderHud(map.getCenter(), 'Centre'));
map.on('zoomend', () => renderHud(map.getCenter(), 'Centre'));

/* ==========================================================
   5. DESSIN — Geoman : Draw Polygon
   ========================================================== */
const drawn = L.featureGroup().addTo(map);
layersCtl.addOverlay(drawn, 'Dessins');

map.pm.setLang('fr');
map.pm.addControls({
  position: 'topleft',
  drawMarker: false, drawCircleMarker: false, drawPolyline: false, drawRectangle: false,
  drawCircle: false, drawText: false, drawPolygon: true,
  editMode: false, dragMode: false, cutPolygon: false, rotateMode: false, removalMode: false
});
map.pm.setGlobalOptions({
  layerGroup: drawn,
  pathOptions: { color: COLORS.cyan, weight: 2.5, fillColor: COLORS.cyan, fillOpacity: 0.22 },
  templineStyle: { color: COLORS.amber }, hintlineStyle: { color: COLORS.amber, dashArray: [5, 5] }
});

function geodesicArea(ll) {
  const R = 6378137, rad = Math.PI / 180; let a = 0;
  for (let i = 0; i < ll.length; i++) {
    const p1 = ll[i], p2 = ll[(i + 1) % ll.length];
    a += (p2.lng - p1.lng) * rad * (2 + Math.sin(p1.lat * rad) + Math.sin(p2.lat * rad));
  }
  return Math.abs(a * R * R / 2);
}
function perimeter(ll) {
  let d = 0; for (let i = 0; i < ll.length; i++) d += map.distance(ll[i], ll[(i + 1) % ll.length]); return d;
}
function pointInRing(pt, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function pointInPolygon(pt, rings) {
  if (!pointInRing(pt, rings[0])) return false;
  for (let k = 1; k < rings.length; k++) if (pointInRing(pt, rings[k])) return false;
  return true;
}
function pointInGeometry(pt, g) {
  if (!g) return false;
  if (g.type === 'Polygon') return pointInPolygon(pt, g.coordinates);
  if (g.type === 'MultiPolygon') return g.coordinates.some(r => pointInPolygon(pt, r));
  return false;
}

function describeDrawing(layer) {
  const ll = layer.getLatLngs()[0];
  const area = geodesicArea(ll), per = perimeter(ll);
  const areaTxt = area >= 1e6 ? `${(area / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km²` : `${nf.format(Math.round(area))} m²`;
  const perTxt = per >= 1000 ? `${(per / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km` : `${Math.round(per)} m`;
  const poly = ll.map(p => [p.lng, p.lat]); poly.push(poly[0]);
  let n = 0, pop = 0;
  communesLayer.eachLayer(l => {
    const c = l.getBounds().getCenter();
    if (pointInRing([c.lng, c.lat], poly)) { n++; pop += l.feature.properties.population || 0; }
  });
  return `<div class="pop"><h3>Polygone dessiné</h3><dl>
      <dt>Aire</dt><dd>${areaTxt}</dd><dt>Périmètre</dt><dd>${perTxt}</dd>
      <dt>Communes*</dt><dd>${n}</dd><dt>Population*</dt><dd>${nf.format(pop)}</dd></dl>
      <p class="foot">* communes dont le centre est dans le polygone</p></div>`;
}
const updateCount = () => { $('drawCount').textContent = drawn.getLayers().length; };
map.on('pm:create', e => {
  e.layer.bindPopup(() => describeDrawing(e.layer));
  e.layer.openPopup(); updateCount();
});
$('clearDraw').addEventListener('click', () => { drawn.clearLayers(); updateCount(); map.closePopup(); });

/* ==========================================================
   6. COUCHES GEOSERVER — WMS / WFS saisies par l'utilisateur
   ========================================================== */
const userLayers = [];           // { id, type, url, name, title, color, layer, state, count, bbox }
const capsCache = {};            // url -> { name: { title, bbox } }
let lyId = 0;
const STORE_KEY = 'webmapping-ogc-layers';

const svcType = () => document.querySelector('input[name=svc]:checked').value;
function setFormMsg(text, ok = false) { const m = $('formMsg'); m.textContent = text; m.classList.toggle('ok', ok); }

function buildUrl(base, params) {
  const u = new URL(base, location.href);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  return u.toString();
}

/* --- GetCapabilities : propose les couches du serveur --- */
async function listCapabilities() {
  const base = $('lyUrl').value.trim(), type = svcType();
  if (!base) return setFormMsg('Saisissez d’abord l’URL du serveur.');
  setFormMsg('Lecture de GetCapabilities…');
  try {
    const res = await fetch(buildUrl(base, { service: type, request: 'GetCapabilities', version: type === 'WMS' ? '1.1.1' : '1.1.0' }));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const xml = new DOMParser().parseFromString(await res.text(), 'text/xml');
    const out = {};
    if (type === 'WMS') {
      xml.querySelectorAll('Layer').forEach(l => {
        const n = l.querySelector(':scope > Name'); if (!n) return;
        const t = l.querySelector(':scope > Title');
        const bb = l.querySelector(':scope > LatLonBoundingBox');
        let bbox = null;
        if (bb) bbox = [[+bb.getAttribute('miny'), +bb.getAttribute('minx')], [+bb.getAttribute('maxy'), +bb.getAttribute('maxx')]];
        out[n.textContent.trim()] = { title: t ? t.textContent.trim() : '', bbox };
      });
    } else {
      xml.querySelectorAll('FeatureType').forEach(ft => {
        const n = ft.querySelector(':scope > Name'); if (!n) return;
        const t = ft.querySelector(':scope > Title');
        out[n.textContent.trim()] = { title: t ? t.textContent.trim() : '', bbox: null };
      });
    }
    const names = Object.keys(out);
    if (!names.length) throw new Error('aucune couche trouvée');
    capsCache[base + type] = out;
    $('capsList').innerHTML = names.map(n => `<option value="${esc(n)}">${esc(out[n].title)}</option>`).join('');
    setFormMsg(`${names.length} couches disponibles : cliquez dans « Nom de la couche » pour choisir.`, true);
    $('lyName').focus();
  } catch (err) {
    console.warn('Capabilities :', err);
    setFormMsg('Impossible de lire GetCapabilities (URL, CORS ou serveur arrêté). Vous pouvez saisir le nom à la main.');
  }
}
$('capsBtn').addEventListener('click', listCapabilities);

/* --- Création des couches --- */
function popupTable(title, props) {
  const rows = Object.entries(props || {}).filter(([, v]) => v !== null && v !== '' && typeof v !== 'object')
    .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${typeof v === 'number' ? nf.format(v) : esc(v)}</dd>`).join('');
  return `<div class="pop"><h3>${esc(title)}</h3><dl>${rows || '<dt>—</dt><dd>aucun attribut</dd>'}</dl></div>`;
}

function createWms(def) {
  def.layer = L.tileLayer.wms(def.url, {
    layers: def.name, format: 'image/png', transparent: true, version: '1.1.1', opacity: 0.85, attribution: 'GeoServer WMS'
  });
  def.layer.on('tileload', () => { if (def.state !== 'ok') { def.state = 'ok'; renderLayerList(); } });
  def.layer.on('tileerror', () => { if (def.state !== 'err') { def.state = 'err'; renderLayerList(); toast(`WMS « ${def.title} » : tuiles non reçues (nom de couche, URL ou CORS)`, true); } });
  def.layer.addTo(map);
}

async function createWfs(def) {
  def.layer = L.geoJSON(null, {
    style: { color: def.color, weight: 2, fillColor: def.color, fillOpacity: 0.25 },
    pointToLayer: (f, ll) => L.circleMarker(ll, { radius: 6, color: '#fff', weight: 1.5, fillColor: def.color, fillOpacity: .9 }),
    onEachFeature: (f, l) => {
      const p = f.properties || {};
      const label = p.nom_fr || p.Nom_Commun || p.nom || p.name || def.title;
      l.bindTooltip(esc(label), { sticky: true });
      l.on('click', e => { if (!infoMode) L.popup().setLatLng(e.latlng).setContent(popupTable(def.title, p)).openOn(map); });
    }
  }).addTo(map);
  def.state = 'wait'; renderLayerList();
  try {
    const res = await fetch(buildUrl(def.url, {
      service: 'WFS', version: '1.1.0', request: 'GetFeature', typeName: def.name,
      outputFormat: 'application/json', srsName: 'EPSG:4326'
    }));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    def.layer.addData(data);
    def.count = (data.features || []).length;
    def.state = 'ok';
    const b = def.layer.getBounds(); if (b.isValid()) { def.bbox = b; }
    toast(`WFS « ${def.title} » chargée · ${def.count} entités`);
  } catch (err) {
    console.warn('WFS :', err);
    def.state = 'err';
    toast(`WFS « ${def.title} » : échec (URL, nom de couche ou CORS)`, true);
  }
  renderLayerList();
}

function addUserLayer({ type, url, name, title }, silent = false) {
  const def = {
    id: ++lyId, type, url, name, title: title || name.split(':').pop(),
    color: LAYER_COLORS[(userLayers.length) % LAYER_COLORS.length], state: 'wait', count: 0, bbox: null, layer: null
  };
  const cap = (capsCache[url + type] || {})[name];
  if (cap && cap.bbox) def.bbox = L.latLngBounds(cap.bbox);
  userLayers.push(def);
  if (type === 'WMS') { createWms(def); } else { createWfs(def); }
  layersCtl.addOverlay(def.layer, `${def.title} (${type})`);
  renderLayerList(); persist();
  if (!silent) toast(`Couche ${type} ajoutée : ${def.title}`);
  return def;
}

function removeUserLayer(id) {
  const i = userLayers.findIndex(l => l.id === id); if (i < 0) return;
  const d = userLayers[i];
  map.removeLayer(d.layer); layersCtl.removeLayer(d.layer);
  userLayers.splice(i, 1); renderLayerList(); persist();
}

function renderLayerList() {
  $('lyCount').textContent = userLayers.length;
  $('layerList').innerHTML = userLayers.map(d => {
    const chipCls = d.state === 'ok' ? 'ok' : d.state === 'err' ? 'err' : 'wait';
    const chipTxt = d.state === 'ok' ? (d.type === 'WFS' ? `${d.count} entités` : 'affichée') : d.state === 'err' ? 'erreur' : 'chargement…';
    const vis = map.hasLayer(d.layer);
    const op = d.type === 'WMS' ? d.layer.options.opacity : (d.layer.options.style.fillOpacity ?? .25) * 2;
    return `<li class="ly" data-id="${d.id}" style="--c:${d.color}">
      <div class="ly-head">
        <span class="badge">${d.type}</span>
        <span class="ly-title" title="${esc(d.title)}">${esc(d.title)}</span>
        <span class="chip ${chipCls}">${chipTxt}</span>
      </div>
      <div class="ly-sub" title="${esc(d.url)}">${esc(d.name)} · ${esc(d.url)}</div>
      <div class="ly-ctrl">
        <label class="switch" title="Afficher / masquer"><input type="checkbox" data-act="vis" ${vis ? 'checked' : ''}><i></i></label>
        <input type="range" min="0.1" max="1" step="0.05" value="${op}" data-act="op" title="Opacité" aria-label="Opacité">
        <button class="icon-btn" data-act="zoom" title="Zoomer sur la couche" ${d.bbox ? '' : 'disabled'}>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500M11 8v6M8 11h6"/></svg></button>
        <button class="icon-btn del" data-act="del" title="Supprimer">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg></button>
      </div></li>`;
  }).join('');
}

$('layerList').addEventListener('input', e => {
  if (e.target.dataset.act !== 'op') return;
  const d = userLayers.find(l => l.id === +e.target.closest('.ly').dataset.id); if (!d) return;
  const v = +e.target.value;
  if (d.type === 'WMS') d.layer.setOpacity(v);
  else { d.layer.options.style = { ...d.layer.options.style, fillOpacity: v / 2, opacity: v }; d.layer.setStyle(d.layer.options.style); }
});
$('layerList').addEventListener('change', e => {
  if (e.target.dataset.act !== 'vis') return;
  const d = userLayers.find(l => l.id === +e.target.closest('.ly').dataset.id); if (!d) return;
  e.target.checked ? d.layer.addTo(map) : map.removeLayer(d.layer);
});
$('layerList').addEventListener('click', e => {
  const btn = e.target.closest('button[data-act]'); if (!btn) return;
  const d = userLayers.find(l => l.id === +btn.closest('.ly').dataset.id); if (!d) return;
  if (btn.dataset.act === 'del') removeUserLayer(d.id);
  if (btn.dataset.act === 'zoom' && d.bbox) map.flyToBounds(d.bbox, { padding: [30, 30], duration: 1 });
});
map.on('overlayadd overlayremove', renderLayerList);

$('layerForm').addEventListener('submit', e => {
  e.preventDefault();
  const url = $('lyUrl').value.trim(), name = $('lyName').value.trim(), title = $('lyTitle').value.trim(), type = svcType();
  if (!url || !name) return;
  if (userLayers.some(l => l.url === url && l.name === name && l.type === type)) return setFormMsg('Cette couche est déjà ajoutée.');
  if (location.protocol === 'https:' && url.startsWith('http:')) setFormMsg('Attention : page en https et serveur en http, le navigateur risque de bloquer la requête.');
  else setFormMsg(`${type} « ${name} » ajoutée.`, true);
  addUserLayer({ type, url, name, title });
  $('lyTitle').value = '';
});

/* Sauvegarde locale des couches saisies */
function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(userLayers.map(({ type, url, name, title }) => ({ type, url, name, title })))); } catch (_) { /* ignoré */ }
}
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
  saved.forEach(s => addUserLayer(s, true));
} catch (_) { /* ignoré */ }
renderLayerList();

/* ==========================================================
   7. BONUS — GetFeatureInfo (GeoJSON, WFS et WMS)
   ========================================================== */
const LABELS = {
  nom_fr: 'Nom', nom_ar: 'Nom (ar)', province: 'Province', code: 'Code', population: 'Population', menages: 'Ménages',
  Nom_Commun: 'Nom', Nom_Comm_1: 'Nom (ar)', Population: 'Population', Nb_Menages: 'Ménages', DP: 'Province', Code_Commu: 'Code'
};
function tableFor(props) {
  const rows = Object.entries(props || {})
    .filter(([k, v]) => v !== null && v !== '' && typeof v !== 'object' && !/^(geom|the_geom|bbox)$/i.test(k))
    .map(([k, v]) => `<tr><th>${esc(LABELS[k] || k)}</th><td>${typeof v === 'number' ? nf.format(v) : esc(v)}</td></tr>`).join('');
  return `<table>${rows}</table>`;
}
const group = (title, chip, cls, body) => `<div class="ins-group"><h3>${esc(title)} <span class="chip ${cls}">${esc(chip)}</span></h3>${body}</div>`;

async function wmsFeatureInfo(d, ll) {
  const crs = L.CRS.EPSG3857, sz = map.getSize(), b = map.getBounds(), pt = map.latLngToContainerPoint(ll);
  const sw = crs.project(b.getSouthWest()), ne = crs.project(b.getNorthEast());
  const url = buildUrl(d.url, {
    service: 'WMS', version: '1.1.1', request: 'GetFeatureInfo', layers: d.name, query_layers: d.name, styles: '',
    srs: 'EPSG:3857', bbox: [sw.x, sw.y, ne.x, ne.y].join(','), width: sz.x, height: sz.y,
    x: Math.round(pt.x), y: Math.round(pt.y), info_format: 'application/json', feature_count: 5
  });
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return (await res.json()).features || [];
}

async function getFeatureInfo(ll) {
  $('inspector').hidden = false;
  $('inspectorBody').innerHTML = '<p class="none">Interrogation en cours…</p>';
  $('inspector').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  const parts = [];

  // 1) communes (GeoJSON local)
  let hit = null;
  communesLayer.eachLayer(l => { if (!hit && pointInGeometry([ll.lng, ll.lat], l.feature.geometry)) hit = l.feature.properties; });
  if (map.hasLayer(communesLayer)) parts.push(group('Communes', 'GeoJSON local', '', hit ? tableFor(hit) : '<p class="none">Aucune commune ici.</p>'));

  // 2) couches WFS chargées / 3) couches WMS visibles
  for (const d of userLayers) {
    if (!map.hasLayer(d.layer)) continue;
    if (d.type === 'WFS' && d.state === 'ok') {
      let f = null;
      d.layer.eachLayer(l => { if (!f && l.feature && pointInGeometry([ll.lng, ll.lat], l.feature.geometry)) f = l.feature.properties; });
      parts.push(group(d.title, 'WFS', 'ok', f ? tableFor(f) : '<p class="none">Aucune entité ici.</p>'));
    } else if (d.type === 'WMS') {
      try {
        const feats = await wmsFeatureInfo(d, ll);
        parts.push(group(d.title, 'WMS GetFeatureInfo', 'ok', feats.length ? feats.map(f => tableFor(f.properties)).join('') : '<p class="none">Aucune entité ici.</p>'));
      } catch (err) {
        console.warn('GetFeatureInfo WMS :', err);
        parts.push(group(d.title, 'WMS', 'err', '<p class="none">Requête GetFeatureInfo impossible (CORS, couche non interrogeable ou serveur arrêté).</p>'));
      }
    }
  }
  $('inspectorBody').innerHTML = parts.join('') || `<p class="none">Aucune couche à interroger à ${fmt(ll.lat)}, ${fmt(ll.lng)}.</p>`;
}

$('infoToggle').addEventListener('click', e => {
  infoMode = !infoMode;
  e.currentTarget.setAttribute('aria-pressed', infoMode);
  e.currentTarget.textContent = infoMode ? 'Désactiver l’interrogation' : 'Activer l’interrogation';
  $('map').classList.toggle('info-mode', infoMode);
  map.closePopup();
  if (infoMode) toast('Cliquez sur la carte pour interroger les couches');
});
map.on('click', e => { if (infoMode && !map.pm.globalDrawModeEnabled()) getFeatureInfo(e.latlng); });

/* ==========================================================
   8. RECHERCHE DE COMMUNE
   ========================================================== */
function goToCommune() {
  const q = $('searchInput').value.trim().toLowerCase();
  const msg = $('searchMsg'); msg.textContent = '';
  if (!q) return;
  const layer = layerByName[q] || Object.entries(layerByName).find(([k]) => k.includes(q))?.[1];
  if (!layer) { msg.textContent = 'Commune introuvable.'; return; }
  if (!map.hasLayer(communesLayer)) communesLayer.addTo(map);
  map.flyToBounds(layer.getBounds(), { maxZoom: 12, duration: 1.1 });
  map.once('moveend', () => L.popup().setLatLng(layer.getBounds().getCenter()).setContent(communePopup(layer.feature.properties)).openOn(map));
}
$('searchButton').addEventListener('click', goToCommune);
$('searchInput').addEventListener('keydown', e => { if (e.key === 'Enter') goToCommune(); });
$('searchInput').addEventListener('change', goToCommune);
