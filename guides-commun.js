/* © 2026 Mistraloc – Tous droits réservés. Code commun aux guides pas à pas (aide, enceinte, micros, deux-enceintes, lumières, fumée).
   1) Guides disponibles sans internet : service worker sw-guides.js, limité aux pages des guides (rien d'autre du site).
   2) « Ce guide t'a aidé ? 👍 / 👎 » à la dernière étape : envoi anonyme (nom du guide + oui/non), 1 fois par guide et par appareil. */
(function(){
  var GUIDES = ['aide', 'enceinte', 'micros', 'deux-enceintes', 'lumieres', 'fumee'];
  var API = 'https://script.google.com/macros/s/AKfycbwqR6HDTI4lbDZxqtruraOBJUklTni0lYWXLAFTAqC_xQABtG40MJ0W2dYDp7xZK0hs/exec';
  var nom = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  if (GUIDES.indexOf(nom) < 0) return;

  // 1) Hors ligne : une portée par page de guide (l'accueil, l'admin, le suivi… ne sont jamais concernés)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    var inscrire = function(){
      GUIDES.forEach(function(g){ navigator.serviceWorker.register('sw-guides.js', { scope: './' + g }).catch(function(){}); });
    };
    if (document.readyState === 'complete') inscrire(); else window.addEventListener('load', inscrire);
  }

  // 2) Avis sur le guide
  var CLE = 'mistraloc_avis_guides';
  function lire(){ try { return JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { return {}; } }
  function ecrire(o){ try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) {} }
  function envoyer(g, v){
    var o = lire(); o[g] = { v: v, envoye: false, t: Date.now() }; ecrire(o);
    if (!window.fetch) return;
    fetch(API + '?action=avis_guide&g=' + encodeURIComponent(g) + '&v=' + v, { mode: 'no-cors', cache: 'no-store', credentials: 'omit' })
      .then(function(){ var o = lire(); if (o[g]) { o[g].envoye = true; ecrire(o); } }, function(){});   // pas d'internet (Wi-Fi des lumières) : renvoyé à la prochaine visite
  }
  // avis donné sans internet : on le renvoie dès que la page est rouverte avec internet (au plus 7 jours après)
  var deja = lire();
  Object.keys(deja).forEach(function(g){
    var a = deja[g];
    if (a && !a.envoye && GUIDES.indexOf(g) >= 0 && Date.now() - (a.t || 0) < 7 * 864e5 && (a.v === 1 || a.v === 0)) envoyer(g, a.v);
  });

  var etapes = document.querySelectorAll('.etape');
  if (!etapes.length || nom === 'aide') return;   // aide.html = menu des guides : pas de question
  var derniere = etapes[etapes.length - 1];
  var st = document.createElement('style');
  st.textContent = '.avis-guide{margin-top:6px;background:var(--card,#1B1230);border:1px solid var(--line,rgba(255,255,255,.1));border-radius:16px;padding:14px;text-align:center}'
    + '.avis-guide p{font-weight:700;font-size:17px;margin-bottom:10px}'
    + '.avis-guide .ag-btns{display:flex;gap:12px;justify-content:center}'
    + '.avis-guide button{flex:1;max-width:150px;border:1px solid var(--line,rgba(255,255,255,.1));background:rgba(255,255,255,.05);color:var(--txt,#F4EEFF);border-radius:999px;padding:12px 10px;font:700 17px Outfit,system-ui,sans-serif;cursor:pointer;transition:transform .15s,background .2s,border-color .2s}'
    + '.avis-guide button:active{transform:scale(.96)}'
    + '.avis-guide button.oui:hover{border-color:var(--cy,#22D3EE)}.avis-guide button.non:hover{border-color:var(--or,#FF7A1A)}'
    + '.avis-guide p.ag-merci{color:var(--mut,#B9AECF);font-size:15px;font-weight:400;margin:0}.avis-guide .ag-merci b{color:var(--txt,#F4EEFF)}'
    + '.avis-guide .ag-wa{display:inline-block;margin-top:10px;padding:10px 18px;border-radius:999px;background:#25D366;color:#062b14;font-weight:800;text-decoration:none}';
  document.head.appendChild(st);
  var bloc = document.createElement('div');
  bloc.className = 'avis-guide';
  derniere.appendChild(bloc);
  function waLien(){ var a = document.getElementById('wa'); return a ? a.getAttribute('href') : 'https://wa.me/33622123963'; }
  function merci(v){
    bloc.innerHTML = '';
    var p = document.createElement('p'); p.className = 'ag-merci';
    p.innerHTML = v === 1 ? '<b>Merci !</b> Bonne fête 🎉' : '<b>Merci !</b> Désolé que ce guide ne t’ait pas aidé. On t’aide tout de suite :';
    bloc.appendChild(p);
    if (v === 0) {
      var a = document.createElement('a'); a.className = 'ag-wa'; a.href = waLien(); a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '💬 Nous écrire sur WhatsApp'; bloc.appendChild(a);
    }
  }
  if (deja[nom] && (deja[nom].v === 1 || deja[nom].v === 0)) { merci(deja[nom].v); return; }
  bloc.innerHTML = '<p>Ce guide t’a aidé ?</p><div class="ag-btns">'
    + '<button type="button" class="oui" data-v="1" aria-label="Oui, ce guide m’a aidé">👍 Oui</button>'
    + '<button type="button" class="non" data-v="0" aria-label="Non, ce guide ne m’a pas aidé">👎 Non</button></div>';
  [].forEach.call(bloc.querySelectorAll('button'), function(b){
    b.addEventListener('click', function(){ var v = +b.getAttribute('data-v'); envoyer(nom, v); merci(v); });
  });
})();
