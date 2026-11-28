/* Genera la muestra del informe PDF de la visita de campo (datos INVENTADOS).
   Uso:  node prototipo/informe/generar.cjs
   Lee los pesos del anexo de "Relevamiento formulario.md", calcula los puntajes con la regla
   vigente (SI suma el peso; NO = 0; N/A sale del denominador; Bien 100 %, Regular 50 %, Mal 0 %),
   escribe informe.html y lo convierte a informe-muestra.pdf con Edge/Chrome en modo headless. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const dir = __dirname, raiz = path.join(dir, "..", "..");
const md = fs.readFileSync(path.join(raiz, "Relevamiento formulario.md"), "utf8");

/* ---------- 1. Catálogo con pesos (parseado del anexo) ---------- */
const metodos = {};
for (const bloque of md.split(/\n(?=\*\*MTS-)/).slice(1)) {
  const cab = bloque.match(/^\*\*(MTS-\d+) (.+?)\*\*/);
  const pasos = [...bloque.matchAll(/^\d+\. (.+?) · peso (\d)/gm)].map(m => ({ t: m[1], w: +m[2] }));
  metodos[cab[1]] = { id: cab[1], nombre: cab[2], pasos };
}
function tabla(titulo) {
  const ini = md.indexOf("### " + titulo);
  const fin = md.indexOf("\n### ", ini + 5) > 0 ? md.indexOf("\n### ", ini + 5) : md.length;
  return md.slice(ini, fin).split("\n").filter(l => /^\| \d+ \|/.test(l)).map(l => {
    const c = l.split("|").map(s => s.trim());
    return { t: c[2], w: parseInt(c[3]), s: c[4] };
  });
}
const sector = "MANT";
const aplica = i => /Todos|MANT/.test(i.s);
const eppOf = tabla("EPP del oficial").filter(aplica);
const eppAy = tabla("EPP del ayudante").filter(aplica);
const herr = tabla("Herramientas").filter(aplica);
const veh = tabla("Vehículo");

/* ---------- 2. Datos de ejemplo (todo inventado) ---------- */
/* Con --corregido se genera la muestra de una visita corregida (versión 2). */
const CORR = process.argv.includes("--corregido");
const V = {
  id: "VCMANT-DNOR-002", empresa: "Empresa Demo Norte S.R.L.", cuit: "30-00000001-1", logoEmpresa: "DN",
  servicio: "Mantenimiento", cuadrilla: "C-12", inspector: "Inspector Demo Uno",
  fecha: "27/11/2026", hora: "14:30", direccion: "Calle Ficticia 1234", ciudad: "Villa Alta",
  sucursal: "Sucursal Centro", ra9: "RA9-000123", tension: ["BT", "MT"], /* BT, MT o las dos: se muestra separado por un guion */
  destinatarios: ["seguridad@empresa-demo-norte.example", "inspector.demo1@consultora.example", "control@consultora.example"],
  obsGeneral: "Cuadrilla organizada y con buena comunicación. Se recomienda reponer los conos de señalización de la camioneta y regularizar la documentación del ayudante nuevo antes de la próxima visita.",
};
V.corr = CORR ? { v: 2, fecha: "29/11/2026", hora: "09:15", quien: "Administrador Demo (consultora)", motivo: "Se corrigió el estado de los guantes de vaqueta de Marcos Díaz y se agregó una observación." } : null;
const codigoVer = V.id + (CORR ? " · v2" : "");
const personas = [
  { n: "Juan Pérez", dni: "10000001", rol: "Oficial", lista: "of", estado: "validado" },
  { n: "Marcos Díaz", dni: "10000005", rol: "Chofer (evaluado como oficial)", lista: "of", estado: "validado" },
  { n: "Luis Fernández", dni: "10000003", rol: "Ayudante", lista: "ay", estado: "validado" },
  { n: "Mario Gómez", dni: "10000099", rol: "Ayudante", lista: "ay", estado: "pendiente" },
];
const vehiculos = [
  { dom: "AC333CC", tipo: "Hidroelevador", marca: "Marca Z", modelo: "Modelo 3", estado: "validado" },
  { dom: "AD999DD", tipo: "Camioneta", marca: "Marca Y", modelo: "Modelo 4", estado: "bloqueado" },
];
/* Respuestas: "S"=Sí, "N"=No, "X"=N/A.  Para EPP y herramientas "SB"=Sí/Bien, "SR"=Sí/Regular, "SM"=Sí/Mal. */
const rep = (n, ex = {}) => Array.from({ length: n }, (_, i) => ex[i] || "S");
const evalMetodos = [
  { id: "MTS-06", r: rep(10, { 6: "X", 8: "N" }), obs: "El operario no usó la soga de servicio para alcanzar herramientas a la barquilla. Se lo corrigió en el momento." },
  { id: "MTS-02", r: rep(10, { 4: "N", 8: "X" }), obs: "Falta verificar el ambiente de trabajo antes de iniciar. Las puestas a tierra no se colocaron en la zona prevista." },
  { id: "MTS-10", r: rep(10, { 6: "N" }), obs: "" },
];
const eppR = {
  "Juan Pérez": rep(14, { 1: "N", 3: "SR", 12: "X", 13: "X", 8: "SB" }).map(x => x === "S" ? "SB" : x),
  "Marcos Díaz": rep(14, { 2: "SR", 6: "SM", 11: "N" }).map(x => x === "S" ? "SB" : x),
  "Luis Fernández": rep(6, { 3: "SR" }).map(x => x === "S" ? "SB" : x),
  "Mario Gómez": rep(6, { 0: "N", 1: "N", 5: "SR" }).map(x => x === "S" ? "SB" : x),
};
const obsEpp = {
  "Juan Pérez": "No se coloca la máscara facial en las tareas de maniobra.",
  "Marcos Díaz": "Guantes de vaqueta en mal estado; recomienda recambio.",
  "Luis Fernández": "", "Mario Gómez": "Sin casco ni lentes al llegar; se le entregaron en obra.",
};
const herrR = {
  AC333CC: rep(15, { 1: "X", 8: "SR", 11: "SB" }).map(x => x === "S" ? "SB" : x),
  AD999DD: rep(15, { 0: "N", 7: "SM", 9: "N", 13: "SR" }).map(x => x === "S" ? "SB" : x),
};
const vehR = { AC333CC: rep(11), AD999DD: rep(11, { 5: "N", 6: "X" }) };
const obsVeh = { AC333CC: "", AD999DD: "Faltan conos de señalización. Extintor próximo a vencer." };
const obsHerr = { AC333CC: "Pértiga acoplable con rayaduras superficiales.", AD999DD: "Escalera simple no disponible en la camioneta." };

/* ---------- 3. Puntaje ---------- */
const fr = { SB: 1, SR: 0.5, SM: 0, S: 1, N: 0 };
function puntuar(items, resp) {
  let o = 0, a = 0;
  items.forEach((it, i) => { const r = resp[i]; if (r === "X") return; a += it.w; o += it.w * fr[r]; });
  return { o, a, p: a ? (o / a) * 100 : null };
}
const pct = n => n == null ? "—" : n.toFixed(1).replace(".", ",") + " %";
const num = n => String(Number.isInteger(n) ? n : n.toFixed(1)).replace(".", ",");
const acum = { met: [0, 0], of: [0, 0], ay: [0, 0], her: [0, 0], veh: [0, 0] };
const sum = (k, s) => { acum[k][0] += s.o; acum[k][1] += s.a; };
evalMetodos.forEach(m => { m.s = puntuar(metodos[m.id].pasos, m.r); sum("met", m.s); });
personas.forEach(p => { p.items = p.lista === "of" ? eppOf : eppAy; p.r = eppR[p.n]; p.s = puntuar(p.items, p.r); sum(p.lista, p.s); });
vehiculos.forEach(v => {
  v.hs = puntuar(herr, herrR[v.dom]); v.vs = puntuar(veh, vehR[v.dom]); sum("her", v.hs); sum("veh", v.vs);
});
const totO = Object.values(acum).reduce((s, x) => s + x[0], 0), totA = Object.values(acum).reduce((s, x) => s + x[1], 0);
const total = (totO / totA) * 100;
const nivel = p => p >= 90 ? ["Satisfactorio", "ok"] : p >= 75 ? ["Aceptable", "mid"] : ["Requiere atención", "bad"];

/* ---------- 4. HTML ---------- */
const e = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const chip = r => ({
  S: ['ok', 'Sí'], N: ['bad', 'No'], X: ['na', 'N/A'],
  SB: ['ok', 'Bien'], SR: ['mid', 'Regular'], SM: ['bad', 'Mal'],
}[r]);
const ch = r => { const [c, t] = chip(r); return `<span class="chip ${c}">${t}</span>`; };
const estadoTag = p => p === "pendiente" ? '<span class="tag red">NO REGISTRADO · PENDIENTE</span>'
  : p === "bloqueado" ? '<span class="tag red">BLOQUEADO · PENDIENTE</span>' : "";
const barra = (s, big) => `<div class="bar ${nivel(s.p)[1]}${big ? " big" : ""}"><i style="width:${s.p}%"></i></div>`;
const logo = "data:image/jpeg;base64," + fs.readFileSync(path.join(dir, "logo-gv.jpg")).toString("base64");

/* Fotos de ejemplo: ilustraciones vectoriales (no son fotos reales). */
const foto = (i, txt) => `<figure><svg viewBox="0 0 320 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Foto de ejemplo ${i}">
<rect width="320" height="210" fill="#dfe4ea"/><rect y="140" width="320" height="70" fill="#b9c2cc"/>
<rect x="150" y="30" width="9" height="130" fill="#6b6d70"/><rect x="118" y="46" width="73" height="6" fill="#6b6d70"/>
<path d="M60 150h60l8-26h38l8 26h60v14H60z" fill="#ea6a0a"/><circle cx="92" cy="168" r="11" fill="#333"/><circle cx="228" cy="168" r="11" fill="#333"/>
<text x="160" y="198" font-size="11" text-anchor="middle" fill="#555" font-family="Segoe UI,Arial">Foto de ejemplo ${i}</text></svg><figcaption>${txt}</figcaption></figure>`;

const dato = (k, v) => `<div class="dato"><span>${k}</span><b>${e(v)}</b></div>`;
const obsBox = (t, ttl = "Observaciones") => `<div class="obs${t ? "" : " vacio"}"><b>${ttl}</b> ${t ? e(t) : "Sin observaciones"}</div>`;

/* Hallazgos de un bloque: ítems en "No" (y "Mal" en EPP/herramientas). Van debajo de las observaciones
   para poder contrastar si el inspector aclaró algo. */
const hallBox = (items, resp, ttl = "Hallazgos") => {
  const l = [];
  items.forEach((it, i) => { const r = resp[i]; if (r === "N" || r === "SM") l.push(`<li>${e(it.t)} <span class="chip ${r === "N" ? "bad" : "bad"}">${r === "N" ? "No" : "Mal"}</span></li>`); });
  return `<div class="hall${l.length ? "" : " vacio"}"><b>${ttl}</b>${l.length ? `<ul>${l.join("")}</ul>` : " Sin hallazgos"}</div>`;
};
function seccionMetodo(m, idx) {
  const def = metodos[m.id], [, cls] = nivel(m.s.p);
  return `<section class="bloque nobreak"><h3><span class="num">${idx}</span> ${def.id} · ${e(def.nombre)}<em class="pt ${cls}">${num(m.s.o)} / ${num(m.s.a)} · ${pct(m.s.p)}</em></h3>
  ${barra(m.s)}
  <table class="t"><thead><tr><th class="c">N°</th><th>Paso del método</th><th class="c">Peso</th><th class="c">Resultado</th></tr></thead><tbody>
  ${def.pasos.map((p, i) => `<tr class="${m.r[i] === 'N' ? 'fila-no' : ''}"><td class="c">${i + 1}</td><td>${e(p.t)}</td><td class="c">${p.w}</td><td class="c">${ch(m.r[i])}</td></tr>`).join("")}
  </tbody></table>${obsBox(m.obs)}${hallBox(def.pasos.map((p, i) => ({ t: `Paso ${i + 1}: ${p.t}` })), m.r)}</section>`;
}
function matriz(items, cols, obs, key) {
  return `<table class="t mx"><thead><tr><th class="c">N°</th><th>Ítem</th><th class="c">Peso</th>${cols.map(c => `<th class="c">${e(c.h)}</th>`).join("")}</tr></thead><tbody>
  ${items.map((it, i) => `<tr><td class="c">${i + 1}</td><td>${e(it.t)}</td><td class="c">${it.w}</td>${cols.map(c => `<td class="c">${ch(c.r[i])}</td>`).join("")}</tr>`).join("")}
  <tr class="sub"><td></td><td colspan="2"><b>Puntaje</b></td>${cols.map(c => `<td class="c"><b>${num(c.s.o)} / ${num(c.s.a)}</b><br>${pct(c.s.p)}</td>`).join("")}</tr></tbody></table>`;
}
const colPers = lista => personas.filter(p => p.lista === lista).map(p => ({ h: p.n.split(" ")[0] + " " + p.n.split(" ")[1][0] + ".", r: p.r, s: p.s }));
const obsPers = lista => personas.filter(p => p.lista === lista).map(p => obsBox(obsEpp[p.n], "Observaciones · " + p.n) + hallBox(p.items, p.r, "Hallazgos · " + p.n)).join("");
const [niv, nivCls] = nivel(total);
const blk = (k, nombre) => { const s = { o: acum[k][0], a: acum[k][1], p: acum[k][1] ? acum[k][0] / acum[k][1] * 100 : null };
  return `<div class="kpi"><div class="kh"><span>${nombre}</span><b>${pct(s.p)}</b></div>${barra(s)}<small>${num(s.o)} de ${num(s.a)} puntos</small></div>`; };

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe ${codigoVer}</title><style>
@page{size:A4;margin:14mm 12mm 16mm;@bottom-left{content:"${codigoVer} · ${V.empresa} · ${V.fecha}";font:8pt "Segoe UI",Arial;color:#777}@bottom-right{content:"Página " counter(page) " de " counter(pages);font:8pt "Segoe UI",Arial;color:#777}}
:root{--or:#ea6a0a;--gr:#6b6d70;--tx:#22252a;--ln:#d9dde2;--ok:#1b7f3b;--okb:#e3f4e8;--mid:#9a5b00;--midb:#fff1d6;--bad:#b3261e;--badb:#fde7e5;--nab:#eceef1}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:9pt/1.35 "Segoe UI",Arial,sans-serif;color:var(--tx)}
.top{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid var(--or);padding-bottom:8px}
.top img{height:38px}.top .tt{text-align:right}.top h1{margin:0;font-size:15pt;letter-spacing:.3px}.top p{margin:2px 0 0;color:var(--gr);font-size:9pt}
.cli{display:flex;align-items:center;gap:10px;margin:10px 0;padding:8px 10px;background:#f6f7f9;border:1px solid var(--ln);border-radius:6px}

.cli b{font-size:11pt}.cli small{display:block;color:var(--gr)}.cli .lg+div{flex:1}.cli .id{text-align:right}.cli .id b{color:var(--or)}
.hero{display:grid;grid-template-columns:150px 1fr;gap:14px;margin:10px 0 6px;align-items:stretch}
.score{border-radius:8px;padding:10px;text-align:center;border:2px solid;display:flex;flex-direction:column;justify-content:center}
.score.ok{border-color:var(--ok);background:var(--okb);color:var(--ok)}.score.mid{border-color:#d98a00;background:var(--midb);color:var(--mid)}.score.bad{border-color:var(--bad);background:var(--badb);color:var(--bad)}
.score small{font-size:8pt;letter-spacing:1px;text-transform:uppercase;font-weight:700}.score .n{font-size:27pt;font-weight:800;line-height:1.1}.score .l{font-weight:700;font-size:9.5pt}.score .d{font-size:8pt;opacity:.85;margin-top:2px}
.kpis{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;align-content:center}
.kpi .kh{display:flex;justify-content:space-between;font-size:9pt}.kpi small{color:var(--gr);font-size:7.5pt}
.bar{height:7px;background:var(--nab);border-radius:4px;overflow:hidden;margin:3px 0}.bar i{display:block;height:100%}
.bar.ok i{background:var(--ok)}.bar.mid i{background:#e09a00}.bar.bad i{background:var(--bad)}
h2{font-size:10.5pt;text-transform:uppercase;letter-spacing:.6px;color:#fff;background:var(--gr);margin:14px 0 6px;padding:4px 8px;border-left:5px solid var(--or);border-radius:2px;break-after:avoid}
h3{font-size:9.5pt;margin:0 0 4px;display:flex;align-items:center;gap:6px;break-after:avoid}h3 .num{background:var(--or);color:#fff;border-radius:50%;width:18px;height:18px;display:grid;place-items:center;font-size:8pt}
h3 em{margin-left:auto;font-style:normal;font-weight:700;font-size:9pt}.pt.ok{color:var(--ok)}.pt.mid{color:var(--mid)}.pt.bad{color:var(--bad)}
.datos{display:grid;grid-template-columns:repeat(4,1fr);gap:6px 12px}.dato span{display:block;font-size:7pt;text-transform:uppercase;letter-spacing:.5px;color:var(--gr)}.dato b{font-weight:600}
.t{width:100%;border-collapse:collapse;font-size:8.2pt}.t th{background:#eef0f3;text-align:left;padding:3px 5px;border:1px solid var(--ln);font-size:7.5pt;text-transform:uppercase;color:#444}
.t td{padding:2.5px 5px;border:1px solid var(--ln)}.t .c{text-align:center}.t tr{break-inside:avoid}.t td:first-child{width:28px}.t.eq td:first-child,.t.eq th:first-child{width:auto}.t .sub td{background:#f6f7f9}.fila-no td{background:#fff6f5}
.t.mx th:nth-child(n+4),.t.mx td:nth-child(n+4){width:78px}
.chip{display:inline-block;min-width:44px;padding:1px 6px;border-radius:9px;font-weight:700;font-size:7.5pt;text-align:center}
.chip.ok{background:var(--okb);color:var(--ok)}.chip.mid{background:var(--midb);color:var(--mid)}.chip.bad{background:var(--badb);color:var(--bad)}.chip.na{background:var(--nab);color:#666}
.tag{display:inline-block;white-space:nowrap;margin-left:4px;background:var(--bad);color:#fff;font-size:6.8pt;font-weight:700;padding:1px 6px;border-radius:3px;letter-spacing:.3px}
.obs{margin:4px 0 0;padding:5px 8px;background:#fafafa;border-left:3px solid var(--or);font-size:8.3pt}.obs.vacio{color:#888;border-left-color:var(--ln)}.obs b{display:block;font-size:7pt;text-transform:uppercase;color:var(--gr);letter-spacing:.5px}
.bloque{margin-bottom:12px}.obs+.obs,.hall+.obs{margin-top:6px}.nobreak{break-inside:avoid}.pb{break-before:page}
.alerta{margin:6px 0;padding:6px 9px;background:var(--badb);border:1px solid #e9b4af;border-radius:5px;color:#7a1c16;font-size:8.3pt}
.sub2{font-size:9pt;font-weight:700;margin:8px 0 3px;color:var(--gr)}
.fotos{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.fotos figure{margin:0;border:1px solid var(--ln);border-radius:5px;overflow:hidden;break-inside:avoid}.fotos svg{width:100%;display:block}.fotos figcaption{padding:3px 6px;font-size:7.5pt;color:#555}
.firma{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-top:10px;break-inside:avoid}
.firma .f{width:230px;text-align:center;border-top:1px solid #444;padding-top:3px;font-size:8.3pt}.firma svg{height:62px;width:230px;display:block}
.noti{margin-top:10px;font-size:8pt;color:#555;border-top:1px solid var(--ln);padding-top:6px}
.top .lg2{width:46px;height:46px;border-radius:6px;background:var(--gr);color:#fff;display:grid;place-items:center;font-weight:700;font-size:15pt}
.top .mid{flex:1;text-align:center}.top .mid h1{font-size:14pt}
.corr{margin:0 0 8px;padding:7px 10px;background:var(--bad);color:#fff;border-radius:5px;font-size:8.8pt}.corr b{font-size:10.5pt;letter-spacing:.5px}
.hall{margin:3px 0 0;padding:5px 8px;background:#fff6f5;border-left:3px solid var(--bad);font-size:8.3pt;break-inside:avoid}.hall b{display:block;font-size:7pt;text-transform:uppercase;color:var(--bad);letter-spacing:.5px}.hall ul{margin:2px 0 0;padding-left:15px}.hall li{margin-bottom:1px}.hall.vacio{background:#fafafa;border-left-color:var(--ln);color:#888}.hall.vacio b{display:inline;color:#888}
.ley{margin-top:8px;font-size:7.6pt;color:#666;border-top:1px solid var(--ln);padding-top:5px}
@media screen{body{max-width:900px;margin:0 auto;padding:14px 16px 40px;background:#fff}.barra{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:10px;background:#22252a;color:#fff;padding:8px 12px;border-radius:6px;margin-bottom:12px;font-size:9.5pt}.barra a{background:var(--or);color:#fff;text-decoration:none;font-weight:700;padding:6px 12px;border-radius:5px}.t{display:block;overflow-x:auto}.datos{grid-template-columns:repeat(2,1fr)}.hero{grid-template-columns:1fr}.fotos{grid-template-columns:1fr 1fr}}
@media print{.barra{display:none}}
</style></head><body>
<div class="barra"><span>Informe ${codigoVer}</span><a href="${CORR ? "informe-muestra-corregido.pdf" : "informe-muestra.pdf"}" target="_blank">Descargar PDF</a></div>

${V.corr ? `<div class="corr"><b>CORREGIDO · VERSIÓN ${V.corr.v}</b> · ${V.corr.fecha} ${V.corr.hora} · por ${e(V.corr.quien)}<br>${e(V.corr.motivo)} Este informe reemplaza a la versión 1.</div>` : ""}
<div class="top"><img src="${logo}" alt="GV Soluciones"><div class="mid"><h1>VISITA DE CAMPO · ${V.servicio.toUpperCase()}</h1><p>Informe de inspección de seguridad</p></div><div class="lg2" title="Logo de la empresa (ejemplo)">${V.logoEmpresa}</div></div>
<div class="cli"><div><b>${e(V.empresa)}</b><small>CUIT ${V.cuit} · ${e(V.sucursal)}</small></div><div class="id"><small>Código de visita</small><b>${codigoVer}</b></div></div>

<div class="hero">
  <div class="score ${nivCls}"><small>Score de la visita</small><div class="n">${pct(total)}</div><div class="l">${niv}</div><div class="d">${num(totO)} de ${num(totA)} puntos</div></div>
  <div class="kpis">${blk("met", "Métodos de trabajo")}${blk("of", "EPP oficiales y chofer")}${blk("ay", "EPP ayudantes")}${blk("her", "Herramientas")}${blk("veh", "Vehículos")}
  <div class="kpi"><div class="kh"><span>Métodos evaluados</span><b>${evalMetodos.length}</b></div><small>${evalMetodos.map(m => m.id).join(" · ")}</small></div></div>
</div>

<h2>Datos de la visita</h2>
<div class="datos">${dato("Fecha", V.fecha)}${dato("Hora", V.hora)}${dato("Cuadrilla", V.cuadrilla)}${dato("Inspector", V.inspector)}
${dato("Dirección", V.direccion)}${dato("Ciudad", V.ciudad)}${dato("Sucursal", V.sucursal)}${dato("N° formulario RA-9", V.ra9)}${dato("Nivel de tensión", V.tension.join(" - "))}</div>

<h2>Equipo de trabajo</h2>
<table class="t eq"><thead><tr><th>Nombre y apellido</th><th>DNI (legajo)</th><th>Rol en la visita</th><th class="c">Puntaje EPP</th></tr></thead><tbody>
${personas.map(p => `<tr><td><b>${e(p.n)}</b> ${estadoTag(p.estado)}</td><td>${p.dni}</td><td>${e(p.rol)}</td><td class="c">${num(p.s.o)} / ${num(p.s.a)} · ${pct(p.s.p)}</td></tr>`).join("")}</tbody></table>
<div class="sub2">Vehículos</div>
<table class="t eq"><thead><tr><th>Dominio</th><th>Tipo</th><th>Marca / modelo</th><th class="c">Herramientas</th><th class="c">Vehículo</th></tr></thead><tbody>
${vehiculos.map(v => `<tr><td><b>${v.dom}</b> ${estadoTag(v.estado)}</td><td>${v.tipo}</td><td>${v.marca} · ${v.modelo}</td><td class="c">${pct(v.hs.p)}</td><td class="c">${pct(v.vs.p)}</td></tr>`).join("")}</tbody></table>
<div class="alerta"><b>Atención:</b> hay personal y un vehículo sin validar en la nómina de la empresa. El vehículo AD999DD figura <b>bloqueado</b>: ya había sido cargado en una visita anterior y sigue pendiente. La empresa debe validarlos.</div>

<div class="ley"><b>Cómo se calcula:</b> «Sí» suma el peso del ítem; «No» suma 0; «N/A» no cuenta. En EPP y herramientas, «Bien» suma el 100 % del peso, «Regular» el 50 % y «Mal» 0 %. El score es la suma de todos los puntos obtenidos sobre los asignados. Semáforo: 90 % o más, Satisfactorio; de 75 % a menos de 90 %, Aceptable; menos de 75 %, Requiere atención.</div>

<h2 class="pb">Métodos de trabajo seguro aplicados</h2>
${evalMetodos.map((m, i) => seccionMetodo(m, i + 1)).join("")}

<h2 class="pb">Equipamiento del personal (EPP)</h2>
<div class="sub2">Oficiales y chofer</div>${matriz(eppOf, colPers("of"))}${obsPers("of")}
<div class="sub2" style="margin-top:12px">Ayudantes</div>${matriz(eppAy, colPers("ay"))}${obsPers("ay")}

<h2 class="pb">Herramientas</h2>
${matriz(herr, vehiculos.map(v => ({ h: v.dom, r: herrR[v.dom], s: v.hs })))}
${vehiculos.map(v => obsBox(obsHerr[v.dom], "Observaciones · " + v.dom) + hallBox(herr, herrR[v.dom], "Hallazgos · " + v.dom)).join("")}

<h2>Vehículos</h2>
${matriz(veh, vehiculos.map(v => ({ h: v.dom, r: vehR[v.dom], s: v.vs })))}
${vehiculos.map(v => obsBox(obsVeh[v.dom], "Observaciones · " + v.dom) + hallBox(veh, vehR[v.dom], "Hallazgos · " + v.dom)).join("")}

<h2 class="pb">Observación general</h2>
${obsBox(V.obsGeneral, "Observación general de la visita")}

<h2>Registro fotográfico</h2>
<div class="fotos">${foto(1, "Zona de trabajo señalizada")}${foto(2, "Hidroelevador en posición")}${foto(3, "Operario en barquilla")}${foto(4, "EPP del personal")}</div>

<div class="firma"><div><svg viewBox="0 0 230 62" xmlns="http://www.w3.org/2000/svg"><path d="M8 44c14-30 22-36 24-26s-14 30-6 30 18-26 28-26-4 22 4 22 14-18 22-18 0 14 8 14 16-10 26-14c-8 4-12 12-4 12s24-10 38-14" fill="none" stroke="#1d3b72" stroke-width="2" stroke-linecap="round"/></svg>
<div class="f">${V.inspector}<br><small>Inspector · firma digital · ${V.fecha} ${V.hora}</small></div></div>
<div style="text-align:right;font-size:8pt;color:#555">Informe generado el ${V.fecha} a las ${V.hora}<br>${V.corr ? "Versión " + V.corr.v + " · corregido el " + V.corr.fecha : "Versión original · sin correcciones"}</div></div>

<div class="noti"><b>Se notificó a:</b> ${V.destinatarios.join(" · ")}<br>Los datos de este informe son de ejemplo.</div>
</body></html>`;

const htmlF = path.join(dir, CORR ? "informe-corregido.html" : "informe.html");
fs.writeFileSync(htmlF, html);

/* ---------- 5. PDF con Edge o Chrome ---------- */
const nav = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(fs.existsSync);
if (!nav) { console.log("No se encontró Edge ni Chrome; abrí informe.html y exportá a PDF."); process.exit(0); }
const pdf = path.join(dir, CORR ? "informe-muestra-corregido.pdf" : "informe-muestra.pdf");
execFileSync(nav, ["--headless", "--disable-gpu", "--no-pdf-header-footer", "--print-to-pdf=" + pdf, "file:///" + htmlF.replace(/\\/g, "/")], { stdio: "ignore" });
console.log("Total", pct(total), "->", pdf);
