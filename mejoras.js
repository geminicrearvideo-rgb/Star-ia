/* Star IA: efectos, subtítulos, cancelar, reintentos y «Mis stickers» */
(() => {
const h = (tag, html, p) => { const e = document.createElement(tag); e.innerHTML = html; p && p.appendChild(e); return e; };
const M = window.MJ = { t: null, fx: {}, sub: [], cancel: false, oculto: false, ab: null };
const cero = () => ({ sat: 100, bri: 100, con: 100, gris: 0, sepia: 0, inv: 0, zoom: false, a: null, b: null });
const ahora = () => M.t ?? (MODE == "v" ? vid.currentTime : CUR);
const enParte = () => { const t = ahora(), f = M.fx; return (f.a == null || t >= f.a) && (f.b == null || t <= f.b); };
M.filtro = () => { const f = M.fx; return enParte() ? `saturate(${f.sat}%) brightness(${f.bri}%) contrast(${f.con}%) grayscale(${f.gris}) sepia(${f.sepia}) invert(${f.inv})` : "none"; };
M.zoom = () => M.fx.zoom && enParte() ? 1.35 : 1;
M.subs = (c, S) => {
  const t = ahora(), l = M.sub.find(x => t >= x.a && t <= x.b); if (!l || !l.tx) return;
  let fs = S / 11; c.font = `bold ${fs}px Arial, sans-serif`;
  const w = c.measureText(l.tx).width; if (w > S * .94) c.font = `bold ${fs = fs * S * .94 / w}px Arial, sans-serif`;
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = fs / 5;
  c.strokeStyle = "#000"; c.fillStyle = "#ffe14d"; c.strokeText(l.tx, S / 2, S * .84); c.fillText(l.tx, S / 2, S * .84);
};

/* ---- cancelar y reintentos ---- */
M.nuevo = () => { M.cancel = false; M.oculto = false; M.ab = new AbortController(); };
M.chk = () => { if (M.cancel) throw new Error("cancelado"); };
document.addEventListener("visibilitychange", () => { if (document.hidden) M.oculto = true; });
M.visible = async () => { while (document.hidden) await espera(300); M.chk(); };
M.reintentar = async fn => {
  for (let i = 0; ; i++) {
    M.chk();
    try { return await fn(); }
    catch (e) {
      M.chk(); if (i >= 4 || /HTTP 40[13]/.test(e.message)) throw e;
      if (JOB) { JOB.sub = "Se cortó el internet. Reintentando…"; jobPintar(); }
      await espera(2000 * (i + 1)); while (!navigator.onLine) { M.chk(); await espera(1000); }
    }
  }
};
const respuesta = async (t, seg) => { for (let i = 0; i < seg; i++) { await espera(1000); try { const r = await fb("GET", `estado/${T}/resp/${t}`); if (r) { fb("DELETE", `estado/${T}/resp/${t}`).catch(() => {}); return r; } } catch (e) {} } return null; };
const pedir = async (datos) => { const t = Date.now(); await fb("PUT", `pedidos/${T}/m${t}`, { ...datos, t }); return t; };
async function cancelar(btn) {
  if (!JOB) return; btn.disabled = true; btn.textContent = "Cancelando…";
  if (JOB.fase === "nav") { M.cancel = true; corte++; M.ab && M.ab.abort(); return; }
  const ref = JOB.t;
  try {
    await fb("DELETE", `pedidos/${T}/c${ref}`);
    const r = await respuesta(await pedir({ accion: "cancelar", ref }), 8);
    if (r && !r.ok) { btn.remove(); return toast(r.tx, "err"); }
    jobCerrar(); quitar(ref); toast("Envío cancelado", "ok");
  } catch (e) { btn.disabled = false; btn.textContent = "Cancelar"; toast("Sin conexión, inténtalo otra vez", "err"); }
}
h("style", '#jb:not(.ok):not(.err):not(.wait){top:calc(62px + env(safe-area-inset-top,0px));bottom:auto;padding:10px 12px}#jb .s{margin:2px 0 6px}#jb .mjb{display:flex;gap:8px}#jb .mjb .btn{margin-top:6px;padding:7px}body.grabando #ed>:not(:first-child){pointer-events:none;opacity:.55}body.grabando :is(#ttk,#admAlm,.tabs),body.enjob #crear{pointer-events:none;opacity:.4}', document.head);
const verEditor = si => { $("ed").hidden = !si; $("home").hidden = si; document.body.classList.toggle("edit", si); if (si) { fit(); dibujar(); } else scrollTo(0, 0); };
const boton = () => {
  if (!JOB || JOB.tipo !== "crear") return;
  let c = jb.querySelector(".mjb");
  if (!c) { c = h("div", "", jb); c.className = "mjb"; }
  if (!c.querySelector(".mjx")) { const b = h("button", "Cancelar", c); b.type = "button"; b.className = "btn mjx"; b.onclick = e => { e.stopPropagation(); cancelar(b); }; }
};
const aj = jobAjustar; jobAjustar = () => {
  aj(); const d = document.body;
  d.classList.toggle("enjob", !!JOB); d.classList.toggle("grabando", !!JOB && JOB.fase === "nav" && JOB.tipo === "crear");
  if (!JOB) return;
  d.classList.remove("job"); d.style.setProperty("--jh", "0px");
  const m = jb.querySelector(".mjm"); if (m) m.textContent = $("ed").hidden ? "Ver el editor" : "Ir al inicio";
};
const ji = jobIniciar; jobIniciar = o => { ji(o); if (o.tipo === "crear") { boton(); jobAjustar(); } };
const jf = jobFase; jobFase = f => { jf(f); if (f === "bot" && JOB) { ls.set("pi_job", String(JOB.t)); boton(); jobAjustar(); } };
const jc = jobCerrar; jobCerrar = () => { jc(); ls.set("pi_job", ""); };
const fin = jobFin; jobFin = (k, p) => { if (JOB && k === "err") quitar(JOB.t); const t = JOB && JOB.t; fin(k, p); ls.set("pi_job", ""); if (k === "ok") alPublicar(t); };
addEventListener("beforeunload", e => { if (creando) { e.preventDefault(); e.returnValue = ""; } });
/* si cerró la página mientras el bot publicaba, retoma la barra en vez de que lo cree otra vez */
const rec = setInterval(() => { if (!T || !EST) return; clearInterval(rec); const t = +ls.get("pi_job"); if (t && Date.now() - t < 600000 && !JOB) { jobIniciar({ tipo: "crear", t, fase: "bot" }); JOB.pct = 58; } }, 500);

/* ---- efectos ---- */
h("style", '#tools>button{font-size:10px;flex:1 1 0;min-width:0;padding-left:0;padding-right:0}.pp[data-t=fx] .btns{display:flex;flex-wrap:wrap;gap:6px}.pp[data-t=fx] .btns .btn{flex:1 0 30%;white-space:nowrap;font-size:13px;padding-left:6px;padding-right:6px}', document.head);
M.fx = cero();
const tb = h("button", '<svg class="i"><use href="#i-magic"/></svg>Efectos', $("tools")); tb.dataset.t = "fx";
const P = { Normal: {}, "Súper color": { sat: 230, con: 120 }, "Blanco y negro": { gris: 1 }, Retro: { sepia: .8, con: 110 }, Negativo: { inv: 1 }, "Deep fried": { sat: 300, con: 200, bri: 110 } };
const rango = (k, n, max) => `<div class="rowt"><span class="l">${n}</span><input type="range" data-k="${k}" min="0" max="${max}" value="100"></div>`;
const fp = h("div", `<div class="btns">${Object.keys(P).map(n => `<button type="button" class="btn" data-p="${n}">${n}</button>`).join("")}</div>
${rango("sat", "Saturación", 300)}${rango("bri", "Brillo", 200)}${rango("con", "Contraste", 200)}
<div class="hint">Mueve la línea de tiempo y marca dónde empieza y termina el efecto. <b id="mjr"></b></div>
<div class="btns"><button type="button" class="btn" data-l="a">Desde aquí</button><button type="button" class="btn" data-l="b">Hasta aquí</button><button type="button" class="btn" data-l="x">Todo</button><button type="button" class="btn" data-z="1">Zoom de golpe</button></div>`, tools.parentNode.querySelector(".pn"));
fp.className = "pp"; fp.dataset.t = "fx"; fp.hidden = true;
function ver() {
  const f = M.fx; fp.querySelectorAll("input").forEach(i => i.value = f[i.dataset.k]);
  fp.querySelector("#mjr").textContent = f.a == null && f.b == null ? "Ahora: todo el sticker." : `Ahora: ${f.a == null ? "inicio" : f.a.toFixed(1) + " s"} a ${f.b == null ? "final" : f.b.toFixed(1) + " s"}.`;
  fp.querySelector("[data-z]").setAttribute("aria-pressed", f.zoom); fp.querySelector("[data-z]").textContent = f.zoom ? "Quitar zoom" : "Zoom de golpe";
  sucio = true; dibujar();
}
fp.oninput = e => { M.fx[e.target.dataset.k] = +e.target.value; ver(); };
fp.onclick = e => {
  const d = (e.target.closest("button") || {}).dataset; if (!d) return; const f = M.fx;
  if (d.p) M.fx = { ...cero(), a: f.a, b: f.b, zoom: f.zoom, ...P[d.p] };
  if (d.l === "x") f.a = f.b = null;
  else if (d.l) { f[d.l] = CUR; if (f.a != null && f.b != null && f.a >= f.b) f[d.l === "a" ? "b" : "a"] = null; }
  if (d.z) f.zoom = !f.zoom;
  ver();
};

/* ---- subtítulos automáticos ---- */
const tsb = h("button", '<svg class="i"><use href="#i-bubble"/></svg>Subtítulos'); tsb.dataset.t = "sub"; $("tools").children[1].after(tsb);
const sp = h("div", '<button type="button" class="btn pri wide">Generar subtítulos del video</button><textarea class="inp" rows="4" hidden aria-label="Corrige los subtítulos, una frase por línea"></textarea><button type="button" class="btn wide" hidden>Quitar subtítulos</button>', tools.parentNode.querySelector(".pn"));
sp.className = "pp"; sp.dataset.t = "sub"; sp.hidden = true;
const [bs, ta, bq] = sp.children;
const limpiarSubs = () => { M.sub = []; ta.hidden = bq.hidden = true; ta.value = ""; };
ta.oninput = () => { const l = ta.value.split("\n"); M.sub.forEach((x, i) => x.tx = (l[i] || "").trim()); dibujar(); };
bq.onclick = () => { nota.textContent = ""; limpiarSubs(); dibujar(); };
async function wav(a, b) {
  const f = propio() ? AUD : ORIG && { buf: ORIG, clips: [{ s: 0, e: ORIG.duration, at: 0 }] }; if (!f) return null;
  const R = 16000, o = new OfflineAudioContext(1, Math.ceil((b - a) * R), R);
  for (const c of f.clips) { const de = Math.max(a, c.at), hasta = Math.min(b, c.at + c.e - c.s); if (hasta - de < .05) continue; const s = o.createBufferSource(); s.buffer = f.buf; s.connect(o.destination); s.start(de - a, c.s + de - c.at, hasta - de); }
  const d = (await o.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + d.length * 2));
  const tx = (p, s) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0))), u = (p, n) => v.setUint32(p, n, true), w = (p, n) => v.setUint16(p, n, true);
  tx(0, "RIFF"); u(4, 36 + d.length * 2); tx(8, "WAVEfmt "); u(16, 16); w(20, 1); w(22, 1); u(24, R); u(28, R * 2); w(32, 2); w(34, 16); tx(36, "data"); u(40, d.length * 2);
  d.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Blob([v], { type: "video/webm" });   // mismo tipo que las demás subidas (URL firmada)
}
let fallo = false;
const nota = h("p", ""); nota.className = "mut"; nota.setAttribute("role", "status"); bs.after(nota);
const estado = (t, mal) => { nota.textContent = t; nota.style.color = mal ? "var(--bad)" : ""; };
bs.onclick = async () => {
  if (JOB || !EST) return toast("Espera a que termine el envío actual", "err");
  const [ini, fn] = marcar(), [a, b] = DUR <= 180 ? [0, DUR] : [ini, fn], yo = audioIdx; bs.disabled = true; bs.textContent = "Procesando, espera un momento…"; estado("No cierres la página. Puede tardar unos segundos.");
  try {
    const au = await wav(a, b); if (!au) throw new Error("El video no tiene sonido o aún está cargando");
    const sl = (+ls.get("sl") || 0) % 3; ls.set("sl", sl + 1);
    if (!(await fetch(EST.slots[sl], { method: "PUT", body: au })).ok) throw new Error("No se pudo subir el audio");
    const r = await respuesta(await pedir({ accion: "subs", slot: sl }), 45);
    if (!r) throw new Error("Star IA no respondió"); if (!r.ok) throw new Error(r.tx);
    if (yo !== audioIdx) return;
    const L = []; let l = null;
    for (const [s, e, p] of r.w) { if (!l || l.n >= 4 || a + s - l.b > .6 || a + e - l.a > 2.5) L.push(l = { a: a + s, b: a + e, tx: p, n: 1 }); else { l.tx += " " + p; l.b = a + e; l.n++; } }
    M.sub = L; ta.value = L.map(x => x.tx).join("\n"); bq.hidden = false; ta.hidden = false; sucio = true; dibujar(); toast("Subtítulos listos", "ok"); estado("Listos. Puedes corregir el texto o quitarlos.");
  fallo = false;
  } catch (e) { fallo = true; const t = /HTTP|fetch|network/i.test(e.message) ? "Falló la conexión. Revisa tu internet." : e.message; estado(t, 1); toast(t, "err"); }
  finally { bs.disabled = false; bs.textContent = fallo ? "Reintentar subtítulos" : "Generar subtítulos del video"; }
};
const ab = abrir; abrir = d => { editando = null; M.fx = cero(); M.t = null; limpiarSubs(); ab(d); ver(); sucio = false; };

/* ---- Mis stickers ---- */
const idb = () => new Promise((ok, no) => { const r = indexedDB.open("staria", 1); r.onupgradeneeded = () => r.result.createObjectStore("s", { keyPath: "cod" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const db = async (modo, fn) => { const d = await idb(); return new Promise((ok, no) => { const tx = d.transaction("s", modo), q = fn(tx.objectStore("s")); tx.oncomplete = () => ok(q.result); tx.onerror = () => no(tx.error); }); };
M.guardar = async x => {
  try {
    if (MODE == "v" && VFILE && VFILE.size < 60e6) Object.assign(x, { src: VFILE, a: +$("a").value, b: +$("b").value });
    await db("readwrite", s => s.put(x));
    const v = (await db("readonly", s => s.getAll())).filter(y => y.src).sort((p, q) => q.t - p.t).slice(2);   // solo 2 videos originales: no llenar el celular
    for (const y of v) { delete y.src; await db("readwrite", s => s.put(y)); }
  } catch (e) {}
};
let editando = null;
function editar(x) {
  if (JOB) return toast("Espera a que termine el envío actual", "err");
  const f = new File([x.src], "sticker.mp4", { type: x.src.type || "video/mp4" });
  $("f").onchange({ target: { files: [f], value: "" } });
  let n = 0; const i = setInterval(() => {
    if (++n > 60) return clearInterval(i);
    if (VFILE !== f || $("ed").hidden) return;
    clearInterval(i); $("a").value = x.a; $("b").value = x.b; marcar(); seek(x.a); dibujar();
    editando = x.cod; toast("Al enviar el nuevo, se borra el anterior", "ok");
  }, 250);
}
async function quitar(t) { ls.set("pi_dup", JSON.stringify(jget("pi_dup", []).filter(x => x.t !== t))); try { for (const x of await db("readonly", s => s.getAll())) if (x.t === t) await db("readwrite", s => s.delete(x.cod)); } catch (e) {} }
const sec = h("section", '<h3 style="margin:18px 0 2px">Tus stickers enviados al grupo</h3><p class="mut" style="margin:0 0 6px">Solo aparecen los que tú creaste y ya están en el grupo. Toca uno para escucharlo.</p><div></div>'); $("crear").after(sec);
const caja = sec.lastElementChild;
let urls = [], todos = false;
const borrar = async cod => {
  const r = await respuesta(await pedir({ accion: "borrar", cod }), 30);
  if (!r) throw new Error("Star IA no respondió"); if (!r.ok) throw new Error(r.tx);
  await db("readwrite", s => s.delete(cod)); return r.tx;
};
async function pintar() {
  callar();
  urls.forEach(URL.revokeObjectURL); urls = []; caja.textContent = "Cargando…";
  let mios, loc;
  try { mios = await fb("GET", `estado/${T}/mios`) || {}; loc = await db("readonly", s => s.getAll()); }
  catch (e) { caja.textContent = "No pude cargar tu historial. Revisa tu internet."; return; }
  const porCod = Object.fromEntries(loc.map(x => [x.cod, x])), orden = Object.entries(mios).sort((a, b) => b[1].t - a[1].t), l = todos ? orden : orden.slice(0, 2);
  caja.textContent = l.length ? "" : "Todavía no hay ninguno. Aparecerán cuando lleguen al grupo.";
  for (const [cod, m] of l) {
    const x = porCod[cod], f = h("div", "", caja); f.className = "hi";
    const url = b => (urls.push(URL.createObjectURL(b)), urls.at(-1));
    if (x) {
      const s = h("button", "", f); s.type = "button"; s.className = "stk"; s.ariaLabel = "Reproducir sticker " + cod;
      const i = h("img", "", s); i.src = url(x.webp); i.alt = "";
      if (x.audio) { h("span", VOZ(0), s).className = "alt"; h("span", "", s).className = "flash"; s.onclick = () => tocar(s, x.audio); }
    }
    h("span", `<b>Enviado al grupo</b><br><small>${cod} · ${new Date(m.t * 1000).toLocaleString()}</small>`, f).style.flex = "1";
        if (x && x.src) { const e = h("button", "Editar", f); e.className = "btn sm"; e.onclick = () => editar(x); }
    const d = h("button", "Borrar", f); d.className = "btn sm bad";
    d.onclick = () => dialogo({ ico: ic("trash"), titulo: "¿Borrar del grupo?", texto: "Se eliminará para todos el sticker " + cod + ".", botones: [{ t: "Cancelar", sec: 1 }, { t: "Borrar", pri: 1, fn: async () => {
      d.disabled = true; d.textContent = "Borrando…";
      try { const tx = await borrar(cod); f.remove(); toast(tx, "ok"); }
      catch (e) { d.disabled = false; d.textContent = "Borrar"; toast(e.message, "err"); }
    } }] });
  }
  if (orden.length > l.length) { const v = h("button", `Ver más (${orden.length - l.length})`, caja); v.className = "btn wide"; v.onclick = () => { todos = true; pintar(); }; }
}
const listo = setInterval(() => { if (T && EST) { clearInterval(listo); pintar(); } }, 700);

/* aviso de sticker casi igual */
let actual = null, reemplazar = null;
M.repetido = () => new Promise(res => {
  const [a, b] = marcar(), k = [MODE, DUR.toFixed(1), MODE == "v" ? VFILE && VFILE.size : IMG.naturalWidth].join("|");
  actual = { k, a, b }; reemplazar = editando;
  if (editando) return res(true);
  const u = jget("pi_dup", []).find(x => x.k === k && Math.abs(x.a - a) < 2 && Math.abs(x.b - b) < 2 && Date.now() - x.f < 900000);
  if (!u) return res(true);
  dialogo({ ico: ic("warn"), titulo: "Ya enviaste uno casi igual", texto: "Fue hace unos minutos. ¿Qué hacemos?", alCerrar: () => res(false), botones: [
    { t: "Reemplazar el anterior", pri: 1, fn: () => { reemplazar = u.cod; res(true); } },
    { t: "Enviar los dos", fn: () => res(true) },
    { t: "No enviar", sec: 1, fn: () => res(false) }] });
});
M.anotar = (t, cod) => actual && ls.set("pi_dup", JSON.stringify([{ ...actual, t, cod, f: Date.now() }, ...jget("pi_dup", [])].slice(0, 10)));
async function alPublicar(t) {
  const viejo = reemplazar; reemplazar = null;
  if (viejo) { try { await borrar(viejo); toast("Quité el anterior del grupo", "ok"); } catch (e) { toast("No pude quitar el anterior: bórralo en la lista", "err"); } }
  pintar();
}

/* ---- barra líquida, historial, tickets y novedades ---- */
h("style", `
#jb:not(.ok):not(.err):not(.wait){border:1px solid #ffffff30;border-radius:22px;box-shadow:0 10px 24px #0007,inset 0 2px 3px #ffffff30,inset 0 -4px 10px #0006}
#jb .bar{position:relative;height:18px;border-radius:20px;box-shadow:inset 0 3px 7px #0009,0 1px 0 #ffffff30}
#jb .bar i{position:relative;overflow:hidden;border-radius:20px;background:linear-gradient(180deg,#ff8ad8,#9b4dff 55%,#5b21d9);animation:none;box-shadow:0 0 14px #b15cff}
#jb .bar i::before{content:"";position:absolute;inset:-2px 0 auto;height:10px;background:radial-gradient(10px 6px at 12px 0,#ffffff90 98%,#0000) 0 0/24px 10px;animation:ola .9s linear infinite}
#jb .bar i::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,#ffffffaa 2px,#0000 3px) 0 0/22px 18px;animation:ola 1.8s linear infinite}
@keyframes ola{to{background-position:48px 0}}
#jb.min:not(.ok):not(.err):not(.wait){padding:6px 12px 8px;left:18%;right:18%}
#jb.min:not(.ok):not(.err):not(.wait) :is(.s,.f,.btn,.mjb){display:none}
#jb.min:not(.ok):not(.err):not(.wait) .t{font-size:11px;margin-bottom:4px;text-align:center}
#jb.min:not(.ok):not(.err):not(.wait) .bar{height:9px}
.hi{display:flex;gap:8px;align-items:center;margin:10px 0;padding:10px;border-radius:18px;background:#8b5cf61f;border:1px solid #8b5cf640;box-shadow:0 5px 14px #0003}
.hi img{border-radius:12px}.hi span{min-width:0}
#tkmini{font-size:0}#tkmini::after{content:"Más tickets";font-size:12px;font-weight:800}
#nv{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:#000a;padding:20px}
#nv>div{position:relative;max-width:340px;padding:22px;border-radius:24px;background:linear-gradient(160deg,#2c1766,#150b2e);color:#fff;box-shadow:0 20px 50px #0009}
#nv li{margin:8px 0}#nv button.x{position:absolute;top:10px;right:10px;width:32px;height:32px;border:0;border-radius:50%;background:#ffffff22;color:#fff}`, document.head);
let grande = false;
const aj2 = jobAjustar; jobAjustar = () => { aj2(); jb.classList.toggle("min", !grande); };
const ji2 = jobIniciar; jobIniciar = o => { grande = false; ji2(o); jobAjustar(); };
jb.addEventListener("click", e => { if (!JOB || e.target.closest("button")) return; grande = !grande; jobAjustar(); });
if (ls.get("pi_news") !== VERSION) {
  const n = h("div", `<div role="dialog" aria-label="Novedades"><button class="x" aria-label="Cerrar">✕</button><h3 style="margin:0">Nueva actualización</h3><small>Versión ${VERSION}</small><ul style="padding-left:18px">${NOVEDADES.cambios.map(t => `<li>${t}</li>`).join("")}</ul></div>`, document.body);
  n.id = "nv"; n.querySelector(".x").onclick = () => { ls.set("pi_news", VERSION); n.remove(); };
}

/* ---- un solo reproductor ---- */
const VOZ = on => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="${on ? "M16 9a4 4 0 010 6M19 6a8 8 0 010 12" : "M3 3l18 18"}"/></svg>`;
const rep = new Audio(); let sonando = null, dir = "";
const marcaVoz = (s, on) => { s.querySelector(".alt").innerHTML = VOZ(on); const p = s.querySelector(".flash"); p.innerHTML = on ? "▶\uFE0E" : "❚❚"; p.classList.remove("ve"); void p.offsetWidth; p.classList.add("ve"); };
const ojo = new IntersectionObserver(l => { if (l.some(e => !e.isIntersecting)) callar(); });
function callar() { rep.pause(); }
rep.onpause = rep.onended = () => { if (sonando && (rep.paused || rep.ended)) marcaVoz(sonando, false); };
rep.onplay = () => sonando && marcaVoz(sonando, true);
function tocar(s, audio) {
  if (sonando === s) return rep.paused ? rep.play() : rep.pause();
  if (sonando) { marcaVoz(sonando, false); ojo.unobserve(sonando); }
  URL.revokeObjectURL(dir); dir = URL.createObjectURL(audio); sonando = s; rep.src = dir; ojo.observe(s); rep.play().catch(() => toast("No se pudo reproducir", "err"));
}
const callarPv = () => { if (!creando && $("pv").dataset.on) { corte++; (window.PVS || []).forEach(x => { try { x.stop(); } catch (e) {} }); } };
$("pv").addEventListener("click", () => { if ($("pv").dataset.on) (window.PVS || []).forEach(x => { try { x.stop(); } catch (e) {} }); }, true);
document.addEventListener("visibilitychange", () => { if (document.hidden) { callar(); callarPv(); } });
addEventListener("pagehide", callar);
document.addEventListener("click", e => { if (!e.target.closest(".stk")) { if (e.target.closest("#crear,.tabs,#tkmini,.nav")) callar(); } }, true);

/* ---- navegar mientras se graba: atrás solo oculta el editor, «Crear sticker» vuelve a él ---- */
const grabando = () => JOB && JOB.tipo === "crear" && JOB.fase === "nav";
for (const [id, ver] of [["atras", false], ["crear", true]]) document.addEventListener("click", e => {
  if (grabando() && e.target.closest("#" + id)) { e.stopImmediatePropagation(); e.preventDefault(); verEditor(ver); }
}, true);
setInterval(() => { if (grabando()) $("atras").disabled = false; }, 400);

h("style", `
body.enjob #crear{pointer-events:auto;opacity:1}
body.grabando #ed>:first-child{pointer-events:auto;opacity:1}
#jb .bar i{background:linear-gradient(180deg,#ffd54a,#ff6a00 45%,#b3130b)!important;box-shadow:0 0 16px #ff6a00!important;animation:lava 1.4s ease-in-out infinite alternate!important}
#jb .bar i::before{background:radial-gradient(12px 7px at 14px 0,#fff3a0 98%,#0000) 0 0/30px 11px;animation:ola 2.2s linear infinite}
#jb .bar i::after{background:radial-gradient(circle,#ffe27acc 3px,#0000 5px) 0 0/27px 20px,radial-gradient(circle,#7a0b0599 4px,#0000 6px) 11px 7px/35px 18px;animation:ola 3s linear infinite}
@keyframes lava{to{filter:brightness(1.3) saturate(1.3)}}
.stk{position:relative;flex:none;width:104px;height:104px;padding:0;border:0;border-radius:14px;overflow:hidden;background:#0004}
.stk img{width:100%;height:100%;object-fit:contain}
.stk .alt{position:absolute;top:6px;right:6px;width:28px;height:28px;border-radius:50%;background:#000a;display:grid;place-items:center}
.stk .flash{position:absolute;inset:0;margin:auto;width:46px;height:46px;border-radius:50%;background:#000a;color:#fff;display:grid;place-items:center;opacity:0;pointer-events:none}
.stk .flash.ve{animation:ve .8s}
@keyframes ve{0%,60%{opacity:1}100%{opacity:0}}
.hi{flex-wrap:wrap}`, document.head);
})();
