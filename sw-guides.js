/* © 2026 Mistraloc – Tous droits réservés.
   Service worker des GUIDES pas à pas (aide, enceinte, micros, deux-enceintes, lumières, fumée) : ils restent lisibles sans internet
   (par ex. téléphone connecté au Wi-Fi « Mistraloc-Lumieres », qui n'a pas internet).
   Enregistré seulement depuis les pages des guides, avec une portée par guide (./lumieres, ./aide…) : l'accueil, l'admin, le suivi,
   le compte ne sont jamais contrôlés. Même dans un guide, seules les ressources de la LISTE ci-dessous sont mises en cache ;
   tout le reste (script.google.com, autres pages…) passe sans être touché.
   Stratégie : réseau d'abord (4 s max pour une page), copie en cache si pas de réseau.
   ⚠ Changer VERSION quand la liste ou ce fichier changent : l'ancien cache est effacé. */
var VERSION = 'v1';
var CACHE = 'mistraloc-guides-' + VERSION;
var PAGES = ['aide', 'enceinte', 'micros', 'deux-enceintes', 'lumieres', 'fumee'];
var FICHIERS = ['guides-commun.js', 'fonts/outfit-latin.woff2', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png',
  'images/partybox-710.webp', 'images/partybox-stage-320.webp', 'images/partybox-ultimate.webp'];
var BASE = new URL('./', self.location).pathname;   // dossier du site (« / » en ligne)

// chemin relatif au site, ou null si la requête ne concerne pas les guides
function cle(url){
  if (url.origin !== self.location.origin) return null;
  if (url.pathname.indexOf(BASE) !== 0) return null;
  var p = url.pathname.slice(BASE.length);
  var page = p.replace(/\.html$/, '');
  if (PAGES.indexOf(page) >= 0) return page + '.html';             // /lumieres et /lumieres.html = la même page
  if (FICHIERS.indexOf(p) >= 0) return p;
  // images : seules les pages des guides sont contrôlées par ce service worker, donc ce sont des images des guides
  if (/^images\/[a-z0-9_\/-]+\.(webp|png|jpe?g|svg)$/.test(p)) return p;
  return null;
}

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    var vus = {};
    function garder(f){
      if (vus[f]) return Promise.resolve(); vus[f] = 1;
      return fetch(BASE + f, { cache: 'no-cache' }).then(function(r){ if (r.ok && r.type === 'basic') return c.put(BASE + f, r); }).catch(function(){});
    }
    // un par un : une page absente (ex. fumee.html pas encore publiée) ne bloque pas les autres.
    // Chaque page est lue pour garder aussi les images qu'elle affiche (photos des guides).
    return Promise.all(FICHIERS.map(garder).concat(PAGES.map(function(pg){
      var f = pg + '.html'; vus[f] = 1;
      return fetch(BASE + f, { cache: 'no-cache' }).then(function(r){
        if (!r.ok || r.type !== 'basic') return;
        return r.clone().text().then(function(h){
          var imgs = [], re = /(?:src|href)="(images\/[^"?#]+)"/g, m;
          while ((m = re.exec(h))) if (cle(new URL(BASE + m[1], self.location))) imgs.push(m[1]);
          return c.put(BASE + f, r).then(function(){ return Promise.all(imgs.map(garder)); });
        });
      }).catch(function(){});
    })));
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k.indexOf('mistraloc-guides-') === 0 && k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url), k = cle(url);
  if (!k) return;                                  // pas un fichier des guides : le navigateur fait comme d'habitude
  if (req.headers.get('range')) return;
  var id = BASE + k;
  e.respondWith(caches.open(CACHE).then(function(c){
    var reseau = fetch(req).then(function(r){
      if (r && r.ok && r.type === 'basic') c.put(id, r.clone()).catch(function(){});
      return r;
    });
    var page = req.mode === 'navigate';
    return new Promise(function(ok, ko){
      var fini = false;
      function deCache(){ return c.match(id).then(function(m){ if (m) { fini = true; ok(m); } return m; }); }
      // page : si le réseau ne répond pas en 4 s (Wi-Fi sans internet), on montre la copie gardée
      var t = page ? setTimeout(function(){ if (!fini) deCache(); }, 4000) : 0;
      reseau.then(function(r){
        if (fini) return; clearTimeout(t);
        if (r.ok) { fini = true; ok(r); return; }
        deCache().then(function(m){ if (!m) { fini = true; ok(r); } });
      }, function(err){
        if (fini) return; clearTimeout(t);
        deCache().then(function(m){ if (!m) { fini = true; ko(err); } });
      });
    });
  }));
});
