(function () {
  "use strict";
  var A = 2027, G = 864e5;
  var MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  var FESTE = {"01-01":"Capodanno","01-06":"Epifania","03-28":"Pasqua","03-29":"Pasqua","04-25":"Liberazione","05-01":"Festa dei lavoratori","06-02":"2 giugno","08-15":"Ferragosto","10-04":"San Francesco","11-01":"Ognissanti","12-08":"Immacolata","12-25":"Natale","12-26":"Santo Stefano"};
  var CHIAVE = "didea-ferie-2027";
  var $ = function (id) { return document.getElementById(id); };
  var S = { tot: 22, sab: false, pat: "", lavoro: "", ponti: {}, periodi: [], giorni: [], gusti: [], citta: "", budget: "" };
  try { var v = JSON.parse(localStorage.getItem(CHIAVE)); if (v && typeof v === "object") for (var k in S) if (k in v && typeof v[k] === typeof S[k]) S[k] = v[k]; } catch (e) {}
  function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(S)); } catch (e) {} }

  // Le date sono numeri di giorno in UTC: niente sorprese con l'ora legale.
  var giorno = function (iso) { return Date.parse(iso + "T00:00:00Z") / G; };
  var iso = function (n) { return new Date(n * G).toISOString().slice(0, 10); };
  var dow = function (n) { return new Date(n * G).getUTCDay(); };
  var bello = function (n) { var d = new Date(n * G); return d.getUTCDate() + " " + MESI[d.getUTCMonth()].slice(0, 3); };
  var intervallo = function (a, b) { var x = bello(a).split(" "), y = bello(b).split(" "); return x[1] === y[1] ? x[0] + "–" + y.join(" ") : x.join(" ") + " – " + y.join(" "); };
  var plur = function (n, uno, tanti) { return n + " " + (n === 1 ? uno : tanti); };
  function esc(t) { var s = document.createElement("span"); s.textContent = t; return s.innerHTML; }
  function festa(n) { var i = iso(n), anno = i.slice(0, 4), md = i.slice(5); if (FESTE[md] && !((md === "03-28" || md === "03-29") && +anno !== A)) return FESTE[md]; return S.pat && i === S.pat ? "Patrono" : ""; }
  function settimanale(n) { var w = dow(n); return w === 0 || (w === 6 && !S.sab); }
  function riposo(n) { return settimanale(n) || !!festa(n); }
  function estendi(a, b) { while (riposo(a - 1)) a--; while (riposo(b + 1)) b++; return [a, b]; }
  function ferieTra(a, b) { var c = 0; for (var n = a; n <= b; n++) if (!riposo(n)) c++; return c; }

  function calcolaPonti() {
    var date = Object.keys(FESTE).map(function (m) { return A + "-" + m; }), viste = {}, out = [];
    if (S.pat && date.indexOf(S.pat) < 0) date.push(S.pat);
    date.sort().forEach(function (i) {
      var h = giorno(i), nome = festa(h);
      if (settimanale(h) || i === A + "-01-01" || i.slice(5) > "12-24") return;
      var a = h, b = h; while (!settimanale(a - 1)) a--; while (!settimanale(b + 1)) b++;
      aggiungi(nome, [[h, h], [a, h], [h, b], [a, b]]);
    });
    aggiungi("Natale e Capodanno", [[giorno(A + "-12-25"), giorno(A + "-12-31")]]);
    function aggiungi(nome, prove) {
      var o = [];
      prove.forEach(function (p) {
        var e = estendi(p[0], p[1]), f = ferieTra(e[0], e[1]), g = e[1] - e[0] + 1, id = iso(e[0]) + "_" + iso(e[1]);
        if (g < 3 || f > 6 || viste[id]) return;
        viste[id] = 1; o.push({ id: id, a: e[0], b: e[1], f: f, g: g });
      });
      if (!o.length) return;
      o.sort(function (x, y) { return x.f - y.f || x.a - y.a; });
      out.push({ nome: nome, o: o, resa: Math.max.apply(null, o.map(function (x) { return x.f ? x.g / x.f : 100 + x.g; })) });
    }
    return out.sort(function (x, y) { return y.resa - x.resa || x.o[0].a - y.o[0].a; });
  }

  function conti() {
    var usati = {}, segno = {}, gratis = {}, tutti = [], n;
    S.periodi.forEach(function (p) { for (n = giorno(p.a); n <= giorno(p.b); n++) { segno[n] = "az"; if (!p.scala) gratis[n] = 1; tutti.push(n); } });
    Object.keys(S.ponti).forEach(function (k) { if (!validi[k + "|" + S.ponti[k]]) return; var x = S.ponti[k].split("_"); for (n = giorno(x[0]); n <= giorno(x[1]); n++) { segno[n] = segno[n] || "si"; tutti.push(n); } });
    S.giorni.forEach(function (i) { n = giorno(i); segno[n] = segno[n] || "si"; tutti.push(n); });
    var obbl = 0, tot = 0;
    tutti.forEach(function (n) { if (usati[n] || riposo(n) || gratis[n]) return; usati[n] = 1; tot++; if (segno[n] === "az") obbl++; });
    var blocchi = [], fatti = {}, lib = 0;
    tutti.sort(function (a, b) { return a - b; }).forEach(function (n) {
      if (fatti[n]) return; var a = n, b = n, ok = function (x) { return riposo(x) || segno[x]; };
      while (ok(a - 1)) a--; while (ok(b + 1)) b++;
      for (var x = a; x <= b; x++) fatti[x] = 1;
      blocchi.push([a, b]); lib += b - a + 1;
    });
    return { f: tot, obbl: obbl, segno: segno, blocchi: blocchi, lib: lib };
  }

  var PONTI = [], validi = {};
  function disegnaPonti() {
    PONTI = calcolaPonti();
    validi = {}; var oggi = giorno(new Date().toISOString().slice(0, 10));
    PONTI.forEach(function (p) { p.o.forEach(function (o) { validi[p.nome + "|" + o.id] = 1; }); });
    $("ponti").innerHTML = PONTI.map(function (p) {
      var o = p.o.filter(function (x) { return x.b >= oggi; }); if (!o.length) return "";
      return '<div class="ponte"><h3>' + p.nome + '</h3><div class="opz">' + o.map(function (x) {
        return '<button type="button" data-p="' + p.nome + '" data-id="' + x.id + '" aria-pressed="false"><span>' + intervallo(x.a, x.b) + '</span><strong>' + plur(x.g, "giorno", "giorni") + '</strong><small>' + (x.f ? plur(x.f, "di ferie", "di ferie") : "zero ferie") + "</small></button>";
      }).join("") + "</div></div>";
    }).join("");
  }
  function disegnaCal() {
    $("cal").innerHTML = MESI.map(function (m, i) {
      var p = Date.UTC(A, i, 1) / G, q = Date.UTC(A, i + 1, 1) / G, h = "";
      for (var x = (dow(p) + 6) % 7; x > 0; x--) h += "<i></i>";
      for (var n = p; n < q; n++) { var f = festa(n), r = riposo(n), t = (n - p + 1); h += r ? '<b class="' + (f ? "festa" : "we") + '" data-n="' + n + '"' + (f ? ' title="' + f + '"' : "") + ">" + t + "</b>" : '<button type="button" data-n="' + n + '" aria-label="' + t + " " + m + '">' + t + "</button>"; }
      return '<div class="m"><h3>' + m + '</h3><div class="g">' + h + "</div></div>";
    }).join("");
  }
  function aggiorna() {
    var c = conti(), R = S.tot - c.f;
    $("etRim").textContent = R < 0 ? "Ferie che mancano" : "Ferie rimaste"; $("rim").textContent = Math.abs(R); $("lib").textContent = c.lib;
    $("riassunto").classList.toggle("troppe", R < 0);
    $("barra").style.width = (S.tot ? Math.min(100, c.f / S.tot * 100) : 0) + "%"; $("barraAz").style.width = (S.tot ? Math.min(100, c.obbl / S.tot * 100) : 0) + "%";
    document.querySelectorAll("#ponti button").forEach(function (b) { b.setAttribute("aria-pressed", S.ponti[b.dataset.p] === b.dataset.id); });
    document.querySelectorAll("#cal [data-n]").forEach(function (b) { var s = c.segno[b.dataset.n]; b.classList.toggle("si", s === "si"); b.classList.toggle("az", s === "az"); });
    $("elenco").innerHTML = S.periodi.map(function (p, i) {
      var f = ferieTra(giorno(p.a), giorno(p.b));
      return "<li><span><strong>" + esc(p.nome) + "</strong><small>" + intervallo(giorno(p.a), giorno(p.b)) + " · " + (p.scala ? plur(f, "giorno di ferie", "giorni di ferie") : "non tocca le tue ferie") + '</small></span><button type="button" data-via="' + i + '" aria-label="Togli ' + esc(p.nome).replace(/"/g, "&quot;") + '">Togli</button></li>';
    }).join("");
    var q = $("quando"), prima = q.value;
    q.innerHTML = c.blocchi.map(function (b) { return '<option value="' + b[0] + "_" + b[1] + '">' + intervallo(b[0], b[1]) + " (" + plur(b[1] - b[0] + 1, "giorno", "giorni") + ")</option>"; }).join("");
    if ([].some.call(q.options, function (o) { return o.value === prima; })) q.value = prima;
    $("viaggioVuoto").hidden = c.blocchi.length > 0; $("viaggioSi").hidden = $("condividi").hidden = c.blocchi.length === 0;
    richiesta(); salva();
  }
  function richiesta() {
    var v = $("quando").value.split("_"); if (v.length < 2) return;
    var a = +v[0], b = +v[1], anno = function (n) { return new Date(n * G).getUTCFullYear(); };
    var d = function (n) { var x = new Date(n * G); return x.getUTCDate() + " " + MESI[x.getUTCMonth()] + " " + anno(n); };
    $("testo").textContent = "Aiutami a scegliere un viaggio dal " + d(a) + " al " + d(b) + ": " + plur(b - a + 1, "giorno", "giorni") + ", viaggio compreso.\n" +
      (S.citta ? "Parto da " + S.citta + ".\n" : "") + (S.budget ? "Budget: " + S.budget + " euro a persona, tutto compreso.\n" : "") + (S.gusti.length ? "Mi interessa: " + S.gusti.join(", ").toLowerCase() + ".\n" : "") +
      "\nCerca sul web e proponimi 3 mete diverse tra loro, in una tabella: meta, perché è adatta in quel periodo, come ci arrivo e in quanto tempo, costo indicativo.\nPer ogni prezzo dimmi se l'hai trovato, e dove, oppure se è una tua stima.\nSe ti manca un'informazione importante, chiedimela prima di rispondere.";
  }

  // comandi
  $("tot").value = S.tot; $("sab").checked = S.sab; $("pat").value = S.pat; $("citta").value = S.citta; $("budget").value = S.budget;
  function setTot(n) { S.tot = Math.min(99, Math.max(0, Math.floor(n) || 0)); aggiorna(); }
  $("tot").oninput = function () { setTot(this.value); }; $("tot").onblur = function () { this.value = S.tot; }; $("tot").onfocus = function () { this.select(); };
  $("meno").onclick = function () { setTot(S.tot - 1); $("tot").value = S.tot; }; $("piu").onclick = function () { setTot(S.tot + 1); $("tot").value = S.tot; };
  function tutto() { disegnaPonti(); disegnaCal(); aggiorna(); }
  $("sab").onchange = function () { S.sab = this.checked; dicoPatrono(); tutto(); };
  $("pat").onchange = function () { S.pat = /^2027-/.test(this.value) ? this.value : ""; dicoPatrono(); tutto(); };
  var GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
  var liscio = function (t) { return t.toLowerCase().normalize("NFD").replace(/[^a-z]/g, ""); };
  function trova(t) { t = liscio(t); if (t === "reggioemilia" || t === "reggionellemilia") t = "reggioemilia"; return t && PATRONI.filter(function (p) { return liscio(p.c) === t; })[0]; }
  function dicoPatrono() {
    var p = trova(S.lavoro), e = $("esitoPat"), n = S.pat && giorno(S.pat), t = "";
    if (n) { var d = new Date(n * G); t = (p && p.d === S.pat ? p.s + ": " : "Patrono: ") + GIORNI[dow(n)] + " " + d.getUTCDate() + " " + MESI[d.getUTCMonth()] + ".";
      if (FESTE[S.pat.slice(5)]) t += " È già festa nazionale, quindi non cambia i conti."; else if (settimanale(n)) t += " Nel 2027 non ti dà un giorno in più."; if (p && p.dubbio && p.d === S.pat) t += " Qui il giorno può cambiare: controlla con la tua azienda."; }
    else if (S.lavoro && !p) t = "Questa città non è nell'elenco: scegli tu il giorno.";
    e.textContent = t; $("cambia").hidden = !n || !$("rigaPat").hidden; if (S.lavoro && !p && document.activeElement !== $("lavoro")) $("rigaPat").hidden = false; $("pat").value = S.pat;
  }
  $("citta-elenco").innerHTML = PATRONI.map(function (p) { return '<option value="' + p.c + '">'; }).join(""); $("lavoro").value = S.lavoro;
  $("lavoro").oninput = $("lavoro").onchange = function (ev) { var v = this.value.trim(), p = trova(v), prima = trova(S.lavoro); if (v !== S.lavoro) { if (p) { S.pat = p.d; $("rigaPat").hidden = true; } else if (prima || !v) S.pat = ""; if (!v) $("rigaPat").hidden = true; S.lavoro = v; } dicoPatrono(); if (ev.type === "change" && v && !p) $("rigaPat").hidden = false; tutto(); };
  $("cambia").onclick = function () { $("rigaPat").hidden = false; this.hidden = true; $("pat").focus(); };
  $("ponti").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (S.ponti[b.dataset.p] === b.dataset.id) delete S.ponti[b.dataset.p]; else S.ponti[b.dataset.p] = b.dataset.id; aggiorna(); };
  $("cal").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; var i = iso(+b.dataset.n), p = S.giorni.indexOf(i); if (p >= 0) S.giorni.splice(p, 1); else if (!b.classList.contains("si") && !b.classList.contains("az")) S.giorni.push(i); aggiorna(); };
  $("dal").onchange = function () { if (this.value && (!$("al").value || $("al").value < this.value)) $("al").value = this.value; };
  $("nuovo").onsubmit = function (e) {
    e.preventDefault(); var a = $("dal").value, b = $("al").value, er = $("errore");
    er.textContent = !a || !b ? "Scegli il primo e l'ultimo giorno." : a.slice(0, 4) !== "2027" || b.slice(0, 4) !== "2027" ? "Per ora la pagina vale solo per il 2027." : b < a ? "L'ultimo giorno viene prima del primo." : "";
    if (er.textContent) return;
    S.periodi.push({ nome: $("nome").value.trim().slice(0, 40) || "Chiusura aziendale", a: a, b: b, scala: $("scala").checked });
    S.periodi.sort(function (x, y) { return x.a < y.a ? -1 : 1; }); $("nome").value = $("dal").value = $("al").value = ""; aggiorna();
  };
  $("elenco").onclick = function (e) { var b = e.target.closest("[data-via]"); if (b) { S.periodi.splice(+b.dataset.via, 1); aggiorna(); } };
  $("gusti").querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", S.gusti.indexOf(b.textContent) >= 0); b.onclick = function () { var i = S.gusti.indexOf(b.textContent); if (i >= 0) S.gusti.splice(i, 1); else S.gusti.push(b.textContent); b.setAttribute("aria-pressed", i < 0); richiesta(); salva(); }; });
  $("citta").oninput = function () { S.citta = this.value.trim(); richiesta(); salva(); }; $("budget").oninput = function () { S.budget = this.value.replace(/\D/g, ""); richiesta(); salva(); }; $("quando").onchange = richiesta;
  $("copia").onclick = function () { var b = this, t = $("testo"); function ok() { b.textContent = "Copiata"; setTimeout(function () { b.textContent = "Copia la richiesta"; }, 2000); } function scegli() { var s = getSelection(), r = document.createRange(); r.selectNodeContents(t); s.removeAllRanges(); s.addRange(r); b.textContent = "Selezionata: ora copiala"; } if (navigator.clipboard) navigator.clipboard.writeText(t.textContent).then(ok, scegli); else scegli(); };
  $("azzera").onclick = function () { S.ponti = {}; S.periodi = []; S.giorni = []; aggiorna(); };

  // immagine da condividere
  function immagine() {
    var c = conti(), t = document.createElement("canvas"), x = t.getContext("2d"), righe = c.blocchi.slice(0, 7); t.width = 1080; t.height = 1350;
    var f = function (p, s) { x.font = p + " " + s + "px Inter, system-ui, sans-serif"; };
    x.fillStyle = "#A8512F"; x.fillRect(0, 0, 1080, 1350); x.fillStyle = "#96472A"; x.beginPath(); x.arc(760, 260, 520, 0, 7); x.fill();
    x.fillStyle = "#FFF3ED"; f(800, 92); x.fillText("Il mio 2027", 80, 180); f(800, 210); x.fillText(c.lib, 72, 410); f(700, 50); x.fillText("giorni liberi con " + c.f + " di ferie", 80, 490);
    x.fillStyle = "#2B2420"; x.beginPath(); if (x.roundRect) x.roundRect(60, 550, 960, 640, 44); else x.rect(60, 550, 960, 640); x.fill();
    righe.forEach(function (b, i) { var y = 636 + i * 82; x.fillStyle = "#FFF3ED"; f(700, 42); x.fillText(intervallo(b[0], b[1]), 110, y); x.textAlign = "right"; x.fillStyle = "#D98A63"; x.fillText(plur(b[1] - b[0] + 1, "giorno", "giorni"), 970, y); x.textAlign = "left"; });
    x.fillStyle = "#FFF3ED"; f(700, 40); x.fillText("Fai il tuo: didea.it/ferie", 80, 1278); return t;
  }
  $("condividi").onclick = function () {
    immagine().toBlob(function (b) {
      var file = new File([b], "ferie-2027.png", { type: "image/png" }), dati = { files: [file], text: "Le mie ferie 2027. Fai le tue: https://didea.it/ferie/" };
      function scarica() { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "ferie-2027.png"; a.click(); }
      if (navigator.canShare && navigator.canShare(dati)) navigator.share(dati).catch(function (e) { if (e.name !== "AbortError") scarica(); }); else scarica();
    });
  };
  // installazione sul telefono
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/ferie/sw.js").catch(function () {});
  var installata = matchMedia("(display-mode: standalone)").matches || navigator.standalone, invito = null;
  if (!installata) {
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); invito = e; $("installa").hidden = $("btnInstalla").hidden = false; });
    window.addEventListener("appinstalled", function () { $("installa").hidden = true; });
    $("btnInstalla").onclick = function () { if (invito) { invito.prompt(); invito = null; this.hidden = true; $("comeInstalla").textContent = "Se hai cambiato idea, la trovi nel menu del browser: «Aggiungi a schermata Home»."; } };
    if (/Instagram|FBAN|FBAV|musical_ly|TikTok/i.test(navigator.userAgent)) { $("installa").hidden = false; $("comeInstalla").textContent = "Per metterla tra le tue app, aprila prima nel browser del telefono: premi i tre puntini in alto e scegli di aprirla nel browser esterno. Poi torna qui."; }
    else if (/iPhone|iPad/.test(navigator.userAgent)) { $("installa").hidden = false; $("comeInstalla").textContent = "Premi il pulsante Condividi del browser, poi «Aggiungi alla schermata Home». Si apre dall'icona, come un'app. I giorni che hai già inserito potresti doverli rimettere."; }
  }
  window.__ferie = { ponti: calcolaPonti, conti: conti, immagine: immagine };
  dicoPatrono(); tutto();
})();
