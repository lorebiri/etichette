"use strict";
/* ============================================================
   ETICHETTE RIFIUTI (CER) — secondo le Linee guida CNR per la gestione dei rifiuti
   (GERITS, Parte seconda, rev. 0 giugno 2022: tab. 5, par. 8.0 "Etichettatura", allegato 3)
   ============================================================ */
const CER_CNR = [
  { c: "06 01 06*", d: "Altri acidi (soluzioni diluite di acidi)" },
  { c: "06 02 05*", d: "Altre basi (soluzioni diluite di basi)" },
  { c: "07 07 03*", d: "Solventi organici alogenati, soluzioni di lavaggio ed acque madri" },
  { c: "07 07 04*", d: "Altri solventi organici, soluzioni di lavaggio ed acque madri (non alogenati)" },
  { c: "16 05 06*", d: "Sostanze chimiche di laboratorio contenenti o costituite da sostanze pericolose, comprese le miscele" },
  { c: "16 05 07*", d: "Sostanze chimiche inorganiche di scarto contenenti o costituite da sostanze pericolose" },
  { c: "16 05 08*", d: "Sostanze chimiche organiche di scarto contenenti o costituite da sostanze pericolose" },
  { c: "18 01 06*", d: "Sostanze chimiche pericolose o contenenti sostanze pericolose (reattivi scaduti in confezione originale)" },
  { c: "15 01 10*", d: "Imballaggi contenenti residui di sostanze pericolose o contaminati da tali sostanze" },
  { c: "15 02 02*", d: "Assorbenti, materiali filtranti, stracci e indumenti protettivi, contaminati da sostanze pericolose" },
  { c: "15 02 03", d: "Assorbenti, materiali filtranti, stracci e indumenti protettivi, diversi da quelli di cui alla voce 15 02 02" },
  { c: "18 01 03*", d: "Rifiuti che devono essere raccolti e smaltiti applicando precauzioni particolari per evitare infezioni" },
  { c: "18 01 04", d: "Rifiuti che non devono essere raccolti e smaltiti applicando precauzioni particolari per evitare infezioni" },
  { c: "18 02 02*", d: "Rifiuti da ricerca sugli animali che devono essere raccolti e smaltiti applicando precauzioni particolari per evitare infezioni" },
  { c: "13 01 13*", d: "Altri oli per circuiti idraulici" },
  { c: "13 02 05*", d: "Scarti di olio minerale per motori, ingranaggi e lubrificazione, non clorurati" },
  { c: "13 02 06*", d: "Scarti di olio sintetico per motori, ingranaggi e lubrificazione" },
  { c: "13 02 08*", d: "Altri oli per motori, ingranaggi e lubrificazione" }
];

const HP_NOMI = { HP1: "Esplosivo", HP2: "Comburente", HP3: "Infiammabile", HP4: "Irritante", HP5: "STOT / tossicità per aspirazione",
  HP6: "Tossicità acuta", HP7: "Cancerogeno", HP8: "Corrosivo", HP9: "Infettivo", HP10: "Tossico per la riproduzione", HP11: "Mutageno",
  HP12: "Libera gas a tossicità acuta", HP13: "Sensibilizzante", HP14: "Ecotossico", HP15: "Può manifestare un pericolo successivamente" };

/* corrispondenza indicazioni di pericolo H → caratteristiche HP (Reg. UE 1357/2014 e 2017/997): è solo un suggerimento,
   la valutazione vera dipende dalle soglie di concentrazione e resta del produttore del rifiuto */
const H_HP = [
  ["HP1", /^(H20[0-5]|H240|H241|EUH001|EUH044)$/], ["HP2", /^H27[0-2]$/],
  ["HP3", /^(H22[0-6]|H228|H242|H25[0-2]|H26[01])$/], ["HP4", /^(H314|H315|H318|H319)$/],
  ["HP5", /^(H304|H335|H37[0-3])$/], ["HP6", /^(H30[0-2]|H31[0-2]|H33[0-2])$/], ["HP7", /^H35[01]/],
  ["HP8", /^H314$/], ["HP10", /^H36[01]/], ["HP11", /^H34[01]/], ["HP12", /^EUH0(29|31|32)$/],
  ["HP13", /^(H317|H334)$/], ["HP14", /^(H400|H41[0-3]|H420)$/], ["HP15", /^(EUH019|EUH044)$/]
];
function hpDaH(hCodici){
  const out = new Set();
  hCodici.forEach(h => H_HP.forEach(([hp, re]) => { if(re.test(h)) out.add(hp); }));
  return [...out].sort((a, b) => parseInt(a.slice(2), 10) - parseInt(b.slice(2), 10));
}

/* classe chimica approssimata di una sostanza: "alo" organico alogenato, "org", "acido", "base", "inorg", "?" */
function classeSostanza(nome, cas){
  const f = (FORMULE[cas] || [""])[0], n = (nome || "").toLowerCase();
  const haC = /C(?![a-z])/.test(f);
  const salino = /^(acido|acid|cloruro|bromuro|ioduro|fluoruro|ipoclorit|clorat|perclorat|bromat|iodat)/.test(n);   // alogeni inorganici: non sono solventi alogenati
  if(!f && !salino && /clor|brom|iod|fluor|chlor/.test(n)) return "alo";
  if(!f && /(sodio|potassio|ammonio|litio|calcio|magnesio|zinco|ferro|rame|argento|bario|alluminio|piombo)\b/.test(n) && !/idrossido/.test(n)) return "inorg";
  if(f && haC) return /Cl|Br|F(?![a-z])|I(?![a-z])/.test(f) ? "alo" : /^C2H4O2$|COOH/.test(f) ? "acido" : "org";
  if(/idrossido|hydroxide|ammoniac|ammonia/.test(n) || /OH$|^NH3$/.test(f)) return "base";
  if(/^acido |^acid /.test(n) || (/^H\d?[A-Z]/.test(f) && !/^H2O2?$/.test(f))) return "acido";
  return f ? "inorg" : "?";
}
/* propone il codice CER dalla tabella CNR (tab. 5): vale per una sostanza o per i componenti di una miscela */
function proponiCER(sostanze){
  sostanze = sostanze.filter(s => s.cas !== "7732-18-5" && !/^(acqua|water)\b/i.test(s.nome || ""));   // l'acqua non cambia il codice
  if(!sostanze.length) return { cer: "", perche: "Solo acqua: non propongo un codice, verifica se è davvero un rifiuto chimico." };
  const cl = sostanze.map(s => classeSostanza(s.nome, s.cas)).filter(Boolean);
  const tutte = x => cl.length && cl.every(c => x.includes(c));
  let cer = "16 05 06*", perche = "miscela o sostanza non riconosciuta con certezza: voce generica per le sostanze chimiche di laboratorio.";
  if(cl.includes("alo")){ cer = "07 07 03*"; perche = "contiene un composto organico alogenato (solventi alogenati)."; }
  else if(tutte(["org"])){ cer = "07 07 04*"; perche = "solvente/i organico/i non alogenato/i."; }
  else if(tutte(["acido"])){ cer = "06 01 06*"; perche = "soluzione di acidi."; }
  else if(tutte(["base"])){ cer = "06 02 05*"; perche = "soluzione di basi."; }
  else if(tutte(["inorg", "acido", "base"])){ cer = "16 05 07*"; perche = "miscela di sostanze inorganiche."; }
  else if(cl.includes("org") && cl.every(c => c !== "?")){ cer = "16 05 06*"; perche = "miscela di sostanze organiche e inorganiche."; }
  return { cer, perche: "Proposta secondo la tab. 5 delle linee guida CNR: " + perche + " Verifica sempre la composizione reale e la scheda di sicurezza." };
}

/* ---------- disegno dell'etichetta (schema dell'allegato 3 delle linee guida CNR) ---------- */
function generaEtichettaRifiuto(d, o){
  const R = d.rifiuto, W = o.w, H = o.h;
  const pad = Math.max(0.8, Math.min(3, Math.min(W, H) * 0.05));
  const peric = /\*\s*$/.test(R.cer);
  const vuoto = "………………";
  const riga = (e, v, b) => par([{ t: e + ": ", b: true }, { t: v, b: !!b }], 1);
  const paras = [];
  if(R.istituto) paras.push(par([{ t: R.istituto, b: true }], 0.85));
  paras.push(par([{ t: "RIFIUTI SPECIALI" + (peric ? " PERICOLOSI" : ""), b: true }], 1.1));
  paras.push(par([{ t: "CODICE CER: ", b: true }, { t: R.cer || vuoto, b: true }], 1.45));
  paras.push(riga("Descrizione", R.desc || vuoto, true));
  paras.push(riga("Produttore/detentore", R.lab ? R.lab + (R.resp ? " (" + R.resp + ")" : "") : vuoto));
  if(R.stato) paras.push(riga("Stato fisico", R.stato));
  if(R.mostraHP && R.hp.length) paras.push(riga("Frasi HP", R.hp.join(", ")));
  paras.push(riga("Peso/quantità", R.peso || vuoto) );
  if(R.volume) paras.push(riga("Volume", R.volume));
  paras.push(riga("Data di chiusura", R.data || vuoto));
  paras.push(riga("ADR", R.adr ? "sì" + (R.un ? " · UN " + R.un : "") + (R.classe ? " · classe " + R.classe : "") + (R.imb ? " · imb. " + R.imb : "") : "no"));
  const nP = d.picto.length, laterale = nP > 0 || peric;
  const colW = laterale ? Math.min(W * 0.3, H * 0.45 * (nP > 3 ? 2 : 1) + 0.01, 40) : 0;
  const testoW = W - 2 * pad - (laterale ? colW + pad : 0);
  const fmax = Math.min(o.fontMax || 3.2, 4), fmin = 1.2;
  let f = corpoMassimo(paras, testoW, H - 2 * pad, fmin, fmax), troncato = false;
  if(!f){ f = fmin; troncato = true; }
  const im = impagina(paras, testoW, f);
  let corpo = svgRighe(im.righe, pad, pad, testoW);
  let latoP = 0;
  if(laterale){
    const x0 = W - pad - colW;
    const rLato = peric ? Math.min(colW, (H - 2 * pad) * (nP ? 0.4 : 0.8)) : 0;
    const colsP = nP > 3 ? 2 : 1, rowsP = Math.ceil(nP / colsP);
    const areaH = H - 2 * pad - (rLato ? rLato + pad : 0);
    latoP = nP ? Math.min(colW / colsP, areaH / rowsP) : 0;
    d.picto.forEach((c, i) => { corpo += svgPitto(c, x0 + (i % colsP) * latoP, pad + Math.floor(i / colsP) * latoP, latoP); });
    if(rLato){   // «R» nera su fondo giallo (rifiuti pericolosi): lettera 10×8 cm, tratto 1,5 cm su quadrato 15×15 cm
      const y0 = H - pad - rLato, fs = rLato * 0.667 / 0.716;
      corpo += '<rect x="' + r2(x0) + '" y="' + r2(y0) + '" width="' + r2(rLato) + '" height="' + r2(rLato) + '" fill="#ffd400" stroke="#000" stroke-width="0.2"/>' +
        '<text x="' + r2(x0 + rLato / 2) + '" y="' + r2(y0 + rLato * 0.835) + '" text-anchor="middle" font-weight="bold" font-size="' + r2(fs) + '" fill="#000">R</text>';
    }
  }
  const info = { pannelli: [], layout: "piana", w: W, h: H, font: f, fontPt: f / PT, xHeight: f * X_HEIGHT, latoPitto: latoP,
    livello: LIVELLI[0], troncato, pad, rifiuto: true };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" class="etichetta-svg" width="' + r2(W) + 'mm" height="' + r2(H) + 'mm" viewBox="0 0 ' + r2(W) + " " + r2(H) +
    '" font-family="' + FONT_ET.replace(/"/g, "'") + '"><rect width="' + r2(W) + '" height="' + r2(H) + '" fill="#fff"/><g class="et-corpo">' + corpo + "</g>" +
    (o.bordo ? '<rect x="0.1" y="0.1" width="' + r2(W - 0.2) + '" height="' + r2(H - 0.2) + '" fill="none" stroke="#9a9a9a" stroke-width="0.2" stroke-dasharray="1 0.8" class="et-bordo"/>' : "") + "</svg>";
  return { svg, info };
}
