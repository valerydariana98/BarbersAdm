/* ==========================================================
   PROTOTIPO · App de reservas para barberías
   HTML + CSS + JS sin dependencias. Navegación por #hash:
     #/                  inicio (elegir tema y rol)
     #/cliente           portada del negocio (vista pública)
     #/cliente/1..4      reserva del cliente
     #/empleado          calendario del empleado
     #/login             ingreso del administrador
     #/admin/<pestaña>   inicio | agenda | servicios | equipo | mas
   ========================================================== */

const app = document.getElementById("app");
// Por ahora solo barbería (los datos guardados usan esta clave)
const theme = "barber";
document.documentElement.dataset.theme = theme;

const state = {
  cart: [], cat: "Todos", assign: {}, day: 0, slot: null,
  name: "", phone: "", empId: "e1", masTab: "reportes", sheet: null,
  rep: { preset: "mes", from: null, to: null }, // reportes: rango de fechas
  finMonth: 0,                                   // finanzas: mes mostrado (0 = actual)
  calMonth: 0, calDay: null,       // calendario: mes mostrado (0 = actual) y día elegido "AAAA-MM-DD"
  agWho: "all",                    // agenda del panel: "all" o id de empleado
  who: { main: null, extra: {} },  // profesional principal y ayudantes por servicio
  plan: null,                      // armado elegido en el paso 2
  draft: null,                     // borrador del formulario abierto en el panel
  crop: null,
};

/* Lo editado desde el panel (servicios, equipo) se guarda en este
   navegador y tiene prioridad sobre data.js */
const edits = JSON.parse(localStorage.getItem("edits") || "{}");
const D = () => ({ ...DATA[theme], ...(edits[theme] || {}) });
function saveEdit(field, value) {
  (edits[theme] = edits[theme] || {})[field] = value;
  localStorage.setItem("edits", JSON.stringify(edits));
}
const svc = (id) => D().services.find((s) => s.id === id);
const member = (id) => D().team.find((m) => m.id === id);
/* Fases: [trabajo, espera, trabajo, espera, trabajo...] en minutos */
const total = (s) => s.phases.reduce((a, b) => a + b, 0);
const waitMin = (s) => s.phases.reduce((a, m, i) => a + (i % 2 ? m : 0), 0);
const hasWait = (s) => s.phases.length > 1;
const phaseParts = (s, start) => { let t = start; return s.phases.map((m, i) => { const p = { a: t, b: t + m, work: i % 2 === 0 }; t += m; return p; }); };
const incompatible = (x, y) => (x.incompat || []).includes(y.id) || (y.incompat || []).includes(x.id);
const overlaps = (a, b, list) => list.some(([x, y]) => a < y && x < b);
const money = (n) => "Bs " + n.toLocaleString("es-BO");
const mins = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + " min" : ""}` : `${m} min`).trim();
const initials = (n) => n.split(" ").map((p) => p[0]).slice(0, 2).join("");
const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const seed = (...a) => { let h = 7; a.join("|").split("").forEach((c) => (h = (h * 31 + c.charCodeAt(0)) % 9973)); return h; };

/* ---------- Iconos (SVG en línea, fáciles de cambiar) ---------- */
const P = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17" cy="7" r="2.5"/><path d="M17 13c3 0 5 1.5 5 4.5"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  razor: '<path d="M4 20 14 10"/><rect x="12" y="3" width="9" height="6" rx="1.5" transform="rotate(45 16.5 6)"/>',
  star: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  hand: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 4 16l-1-3a1.5 1.5 0 0 1 2.8-1L8 15"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  leaf: '<path d="M5 19C5 10 10 5 20 4c-1 10-6 15-15 15z"/><path d="M5 19 13 11"/>',
  store: '<path d="M4 9h16l-1.5-5h-13zM5 9v11h14V9M10 20v-5h4v5"/>',
  pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  today: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15" r="2"/>',
};
const CAT_ICON = { Cabello: "scissors", Barba: "razor", Extras: "star", Color: "drop", "Uñas": "hand", "Cejas y pestañas": "eye", Spa: "leaf" };
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

/* ---------- Fotos (portada, logo y servicios) ----------
   Las que se suben desde el panel se guardan en este navegador
   (localStorage) y reemplazan a las de data.js. */
const uploads = JSON.parse(localStorage.getItem("uploads") || "{}");
const photo = (key, fallback) => uploads[`${theme}:${key}`] || fallback || "";
const logoHTML = (cls = "") => {
  const src = photo("logo", D().logo);
  return src ? `<img class="brand-mark img ${cls}" src="${src}" alt="Logo">` : `<div class="brand-mark ${cls}">${D().mark}</div>`;
};
function storeUpload(key, dataUrl) {
  const id = `${theme}:${key}`;
  uploads[id] = dataUrl;
  try { localStorage.setItem("uploads", JSON.stringify(uploads)); toast("Foto actualizada"); }
  catch { delete uploads[id]; toast("No hay espacio para más fotos en este navegador"); }
}
// Portada: se guarda tal cual (solo se achica para que no pese)
function saveCover(key, img) {
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  storeUpload(key, c.toDataURL("image/jpeg", 0.82));
  render();
}
document.addEventListener("change", (e) => {
  const el = e.target.closest("[data-upload]");
  if (!el || !el.files[0]) return;
  const key = el.dataset.upload;
  const img = new Image();
  img.onload = () => (key === "cover" ? saveCover(key, img) : openCrop(key, img));
  img.src = URL.createObjectURL(el.files[0]);
  el.value = ""; // permite volver a elegir el mismo archivo
});

/* ---------- Recorte cuadrado (fotos del catálogo y logo) ----------
   cx, cy = centro del encuadre en píxeles de la foto original */
function openCrop(key, img) {
  state.crop = { key, img, zoom: 1, cx: img.width / 2, cy: img.height / 2, prev: state.sheet };
  state.sheet = sheetCrop;
  render();
}
function sheetCrop() {
  return `<div class="sheet-bg"><div class="sheet">
    <div class="grab"></div><h2>Ajusta la foto</h2>
    <p class="small muted" style="margin-top:4px">Las fotos ${state.crop.key === "logo" ? "del logo" : state.crop.key.startsWith("emp:") ? "de perfil" : "del catálogo"} son cuadradas. Arrastra para encuadrar y usa el zoom.</p>
    <div class="crop-box mt" id="crop-box"><img id="crop-img" src="${state.crop.img.src}" alt="" draggable="false"></div>
    <div class="row mt"><span class="small muted">Zoom</span>
      <input id="crop-zoom" class="grow" type="range" min="1" max="3" step="0.01" value="${state.crop.zoom}"></div>
    <div class="stack mt">
      <button class="btn" data-act="cropok">Usar foto</button>
      <button class="btn ghost" data-act="cropcancel">Cancelar</button>
    </div></div></div>`;
}
function cropView() {
  const c = state.crop, box = document.getElementById("crop-box");
  const B = box.clientWidth, { width: w, height: h } = c.img;
  const sc = (B / Math.min(w, h)) * c.zoom;   // escala foto -> pantalla
  const half = B / 2 / sc;                    // medio lado del encuadre, en px de la foto
  c.cx = Math.min(Math.max(c.cx, half), w - half);
  c.cy = Math.min(Math.max(c.cy, half), h - half);
  return { B, sc, half };
}
function cropApply() {
  const el = document.getElementById("crop-img");
  if (!el) return;
  const { B, sc } = cropView(), c = state.crop;
  Object.assign(el.style, { width: `${c.img.width * sc}px`, left: `${B / 2 - c.cx * sc}px`, top: `${B / 2 - c.cy * sc}px` });
}
function cropBind() {
  const box = document.getElementById("crop-box");
  if (!box) return;
  let last = null;
  box.onpointerdown = (e) => { last = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); };
  box.onpointermove = (e) => {
    if (!last) return;
    const { sc } = cropView();
    state.crop.cx -= (e.clientX - last[0]) / sc;
    state.crop.cy -= (e.clientY - last[1]) / sc;
    last = [e.clientX, e.clientY];
    cropApply();
  };
  box.onpointerup = box.onpointercancel = () => (last = null);
  box.onwheel = (e) => { e.preventDefault(); setZoom(state.crop.zoom - e.deltaY / 500); };
  document.getElementById("crop-zoom").oninput = (e) => setZoom(Number(e.target.value));
  cropApply();
}
function setZoom(z) {
  state.crop.zoom = Math.min(3, Math.max(1, z));
  document.getElementById("crop-zoom").value = state.crop.zoom;
  cropApply();
}
function cropSave() {
  const c = state.crop, { half } = cropView();
  const size = c.key === "logo" ? 300 : 800;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  cv.getContext("2d").drawImage(c.img, c.cx - half, c.cy - half, half * 2, half * 2, 0, 0, size, size);
  storeUpload(c.key, cv.toDataURL(c.key === "logo" ? "image/png" : "image/jpeg", 0.82));
  cropClose();
}
function cropClose() {
  URL.revokeObjectURL(state.crop.img.src);
  state.sheet = state.crop.prev;
  state.crop = null;
  render();
}

/* ---------- Orden de categorías ----------
   El dueño las ordena arrastrando los filtros en el catálogo del panel.
   Se guarda en este navegador y se usa también en la vista del cliente. */
const catOrder = JSON.parse(localStorage.getItem("catOrder") || "{}");
function categories() {
  const all = [...new Set(D().services.map((s) => s.cat))];
  const saved = (catOrder[theme] || []).filter((c) => all.includes(c));
  return [...saved, ...all.filter((c) => !saved.includes(c))];
}
// Categorías que se muestran al editar un servicio: las del catálogo + las recién agregadas
function sheetCats() {
  const list = [...categories(), ...(state.newCats || [])];
  if (state.draft && state.draft.cat) list.push(state.draft.cat);
  return [...new Set(list)].filter((c) => !(state.goneCats || []).includes(c) || (state.draft && state.draft.cat === c));
}
function saveCatOrder(list) {
  catOrder[theme] = list;
  localStorage.setItem("catOrder", JSON.stringify(catOrder));
}

let drag = null, skipClick = false;
document.addEventListener("pointerdown", (e) => {
  const pill = e.target.closest(".cat-bar.sortable .pill[data-cat]");
  if (!pill) return;
  // Mantener presionado para arrastrar (en el mouse basta con mover)
  drag = { pill, x: e.clientX, y: e.clientY, on: false, mouse: e.pointerType === "mouse" };
  drag.timer = setTimeout(() => startDrag(), drag.mouse ? 9999 : 280);
});
function startDrag() {
  if (!drag) return;
  drag.on = true;
  drag.pill.classList.add("dragging");
  navigator.vibrate?.(15);
}
document.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
  if (!drag.on) {
    if (drag.mouse && moved > 6) startDrag();
    else if (moved > 8) { clearTimeout(drag.timer); drag = null; } // era un desplazamiento
    return;
  }
  const bar = drag.pill.parentElement;
  const target = [...bar.querySelectorAll(".pill[data-cat]")].find((p) => {
    const r = p.getBoundingClientRect();
    return p !== drag.pill && e.clientX > r.left && e.clientX < r.right;
  });
  if (target) {
    const r = target.getBoundingClientRect();
    target.parentElement.insertBefore(drag.pill, e.clientX > r.left + r.width / 2 ? target.nextSibling : target);
  }
  const br = bar.getBoundingClientRect(); // desplaza la barra si llegas al borde
  if (e.clientX > br.right - 30) bar.scrollLeft += 8;
  if (e.clientX < br.left + 30) bar.scrollLeft -= 8;
});
const endDrag = () => {
  if (!drag) return;
  clearTimeout(drag.timer);
  if (drag.on) {
    saveCatOrder([...drag.pill.parentElement.querySelectorAll(".pill[data-cat]")].map((p) => p.dataset.cat));
    skipClick = true;
    drag = null;
    render();
    toast("Orden de categorías guardado");
  } else drag = null;
};
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
// mientras se arrastra, que la página no se desplace
document.addEventListener("touchmove", (e) => { if (drag && drag.on) e.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", (e) => { if (e.target.closest(".cat-bar.sortable")) e.preventDefault(); });

/* PROTOTIPO: todos los WhatsApp se envían a este número de prueba,
   para no escribirle por error a un número real. Para producción,
   waLink debe usar el número que recibe. */
const TEST_WA = "59165334589";
const waLink = (phone, text) => `https://wa.me/${TEST_WA}?text=${encodeURIComponent(text)}`;
// PROTOTIPO: puerta arriba a la derecha para volver rápido al inicio
const exitBtn = () => `<a class="icon-btn exit-btn" href="#/" aria-label="Salir al inicio" title="Salir al inicio">${icon("out")}</a>`;
// Logo de WhatsApp pequeño (para indicar que el teléfono abre un chat)
const WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
const fmtPhone = (p) => `+${p.slice(0, 3)} ${p.slice(3, 7)} ${p.slice(7)}`;

/* ---------- Armado de la cita (lógica de tiempos muertos) ----------
   El cliente recibe UN trabajo a la vez. Las esperas de un servicio
   (ej. la hora del lifting) duran exacto y ahí se hace otro servicio
   compatible. Reglas:
   1. Los servicios con espera tienen fases fijas: se busca el primer
      inicio en que su trabajo no choque con otro trabajo del cliente.
   2. Los servicios sin espera rellenan los huecos y se pueden PAUSAR:
      si la espera de otro termina, se detienen, se hace lo pendiente
      y se retoman (piezas de mínimo MIN_PIECE minutos).
   3. Dos servicios no compatibles nunca se cruzan: uno después del otro.
   opts.first / opts.last fuerzan servicios al inicio o al final
   (sirve para acomodar al profesional que hace solo una parte). */
const MIN_PIECE = 10;
function plan(ids, opts = {}) {
  const first = opts.first || [], last = opts.last || [];
  const items = ids.map(svc);
  const rank = (s) => (first.includes(s.id) ? 0 : last.includes(s.id) ? 3 : hasWait(s) ? 1 : 2);
  const order = [...items].sort((a, b) => rank(a) - rank(b) || (hasWait(a) ? waitMin(b) - waitMin(a) : total(b) - total(a)));
  const placed = [];
  order.forEach((s) => {
    const min = last.includes(s.id) ? Math.max(0, ...placed.filter((p) => !last.includes(p.s.id)).map((p) => p.end)) : 0;
    const work = placed.flatMap((p) => p.parts.filter((x) => x.work).map((x) => [x.a, x.b]));
    const inc = placed.filter((p) => incompatible(p.s, s)).map((p) => [p.start, p.end]);
    let parts;
    if (hasWait(s)) {
      for (let t = min; ; t += 5) {
        const ps = phaseParts(s, t);
        if (ps.every((x) => !x.work || !overlaps(x.a, x.b, work)) && !overlaps(t, t + total(s), inc)) { parts = ps; break; }
      }
    } else {
      const blocked = [...work, ...inc].sort((a, b) => a[0] - b[0]);
      const fill = (t0) => {
        const out = []; let left = total(s), t = t0;
        while (left > 0) {
          const hit = blocked.find(([x, y]) => t >= x && t < y);
          if (hit) { t = hit[1]; continue; }
          const next = blocked.reduce((m, [x]) => (x > t ? Math.min(m, x) : m), Infinity);
          if (next - t < Math.min(MIN_PIECE, left)) { t = next; continue; }
          const take = Math.min(left, next - t);
          out.push({ a: t, b: t + take, work: true });
          left -= take; t += take;
        }
        return out;
      };
      // si quedara "abrazando" a un servicio no compatible, empieza después de él
      let t0 = min;
      for (;;) {
        parts = fill(t0);
        const a = parts[0].a, b = parts[parts.length - 1].b;
        const clash = inc.find(([x, y]) => a < y && x < b);
        if (!clash) break;
        t0 = clash[1];
      }
    }
    placed.push({ s, parts, start: parts[0].a, end: parts[parts.length - 1].b });
  });
  placed.sort((a, b) => a.start - b.start);
  const end = Math.max(0, ...placed.map((p) => p.end));
  const naive = items.reduce((a, s) => a + total(s), 0);
  return { items: placed, end, naive, saved: naive - end, price: items.reduce((a, s) => a + s.price, 0) };
}

/* ---------- Horario de trabajo, días libres y cierres ---------- */
const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // la semana empieza en lunes
const dayPlural = (wd) => { const n = DAY_NAMES[wd].toLowerCase(); return n.endsWith("s") ? n : n + "s"; }; // "los sábados", "los lunes"
const fromKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
// Días especiales del negocio: { date } = cerrado; { date, hours: [de, a] } = horario distinto ese día
const bizSpecialOn = (date) => (D().closures || []).find((c) => c.date === dayKey(date));
const closureOn = (date) => { const c = bizSpecialOn(date); return c && !c.hours ? c : null; };
// Día especial de un empleado: { date } = no trabaja; { date, hours: [de, a] } = horario distinto ese día
const specialOn = (m, date) => (m.daysOff || []).find((o) => o.date === dayKey(date));
const dayOffOn = (m, date) => { const x = specialOn(m, date); return x && !x.hours ? x : null; };
// Horario de atención del negocio para un día de la semana: ["09:00","20:00"] o null (no abre)
const bizWeek = (wd) => (D().hours || {})[wd] || null;
const outsideBiz = (wd, h) => { const b = bizWeek(wd); return !!h && (!b || h[0] < b[0] || h[1] > b[1]); };
// Horario del negocio para una fecha concreta (tiene en cuenta sus días especiales)
const bizDay = (date) => { const c = bizSpecialOn(date); return c ? c.hours || null : bizWeek(date.getDay()); };
const outsideBizDay = (date, h) => { const b = bizDay(date); return !!h && (!b || h[0] < b[0] || h[1] > b[1]); };
// [inicio, fin] en minutos en que trabaja ese día, o null si no atiende.
// Nunca sale del horario de atención del negocio.
function hoursFor(m, date) {
  if (!m || closureOn(date) || dayOffOn(m, date)) return null;
  const b = bizDay(date);
  if (!b) return null;
  const sp = specialOn(m, date);
  const h0 = sp && sp.hours ? sp.hours : (m.schedule || {})[date.getDay()];
  const h = h0 && [h0[0] > b[0] ? h0[0] : b[0], h0[1] < b[1] ? h0[1] : b[1]];
  if (h && h[0] >= h[1]) return null;
  return h ? [toMin(h[0]), toMin(h[1])] : null;
}
// Por qué no atiende un día (para mostrarlo)
function offReason(m, date) {
  if (closureOn(date)) return "Negocio cerrado";
  if (!bizDay(date)) return `El negocio no abre los ${dayPlural(date.getDay())}`;
  if (m && dayOffOn(m, date)) return "No trabaja este día";
  return `No trabaja los ${dayPlural(date.getDay())}`;
}
function updateMember(id, fn) {
  saveEdit("team", D().team.map((m) => (m.id === id ? fn(JSON.parse(JSON.stringify(m))) : m)));
}

/* Datos simulados de un cliente (deterministas a partir del nombre) */
const clientPhone = (name) => `5917${String(1000000 + ((seed(name, "tel") * 7919) % 8999999)).slice(0, 7)}`;
const clientVisits = (name) => 1 + (seed(name, "visitas") % 18);

/* Datos simulados de reservas (deterministas), dentro del horario de cada uno */
/* Citas de ejemplo. Se generan con el horario ORIGINAL del ejemplo, así
   no desaparecen si luego cambia un horario o se cierra el día: quedan
   marcadas "fuera de horario" para que el negocio las reprograme.
   Lo que se edita o borra se guarda en apptRemoved / apptExtra. */
function baseHours(m, date) {
  const B = DATA[theme], bm = B.team.find((t) => t.id === m.id) || m, k = dayKey(date);
  if ((B.closures || []).some((c) => c.date === k && !c.hours)) return null;
  const sp = (bm.daysOff || []).find((o) => o.date === k);
  if (sp && !sp.hours) return null;
  const b = (B.hours || {})[date.getDay()], h0 = sp && sp.hours ? sp.hours : (bm.schedule || {})[date.getDay()];
  if (!b || !h0) return null;
  const a = h0[0] > b[0] ? h0[0] : b[0], z = h0[1] < b[1] ? h0[1] : b[1];
  return a < z ? [toMin(a), toMin(z)] : null;
}
function genAppts(m, date) {
  const h = baseHours(m, date), B = DATA[theme], bm = B.team.find((t) => t.id === m.id) || m;
  const skills = (bm.skills || []).filter(svc);
  if (!h || !skills.length) return [];
  const n = seed(m.id, date.toDateString()) % 4;
  const out = [];
  let hour = Math.ceil(h[0] / 60) + (seed(date.getDate(), m.id) % 2);
  for (let i = 0; i < n; i++) {
    const s = svc(skills[seed(i, m.id, date.getDate()) % skills.length]);
    const time = `${String(hour).padStart(2, "0")}:${i % 2 ? "30" : "00"}`;
    if (toMin(time) + total(s) > h[1]) break;
    const c = D().clients[seed(i, date.getDate(), m.id) % D().clients.length];
    out.push({ time, s, client: c, phone: clientPhone(c) });
    hour += 1 + Math.ceil(total(s) / 60);
  }
  return out;
}
function apptsFor(memberId, date) {
  const m = member(memberId);
  if (!m) return [];
  const dk = dayKey(date), removed = D().apptRemoved || [], h = hoursFor(m, date);
  const gen = genAppts(m, date).map((a, i) => ({ ...a, key: `g|${m.id}|${dk}|${i}` })).filter((a) => !removed.includes(a.key));
  const extra = (D().apptExtra || []).filter((x) => x.member === m.id && x.date === dk && svc(x.sid))
    .map((x) => ({ time: x.time, s: svc(x.sid), client: x.client, phone: x.phone, key: `x|${x.id}` }));
  const att = D().apptAttend || {};
  return [...gen, ...extra].sort((a, b) => a.time.localeCompare(b.time)).map((a, idx) => ({ ...a, member: m, idx, date: dk, attend: att[a.key] || null,
    outside: !h || toMin(a.time) < h[0] || toMin(a.time) + total(a.s) > h[1] }));
}
function findAppt(key) {
  if (!key) return null;
  const [kind, a, b] = key.split("|");
  if (kind === "g") return apptsFor(a, fromKey(b)).find((x) => x.key === key) || null;
  const x = (D().apptExtra || []).find((e) => e.id === a);
  return x ? apptsFor(x.member, fromKey(x.date)).find((y) => y.key === key) || null : null;
}

/* ---------- Router ---------- */
function go(hash) { location.hash = hash; }
window.addEventListener("hashchange", () => { state.sheet = null; state.prevSheet = null; state.crop = null; render(); window.scrollTo(0, 0); });

function render() {
  const [route = "", sub] = location.hash.replace(/^#\/?/, "").split("/");
  state.route = route;
  const views = { "": vLanding, cliente: vCliente, empleado: vEmpleado, login: vLogin, admin: vAdmin };
  const keep = state.sheet && state.sheet === render.lastSheet ? document.querySelector(".sheet")?.scrollTop : null;
  app.innerHTML = (views[route] || vLanding)(sub) + (state.sheet ? state.sheet() : "");
  render.lastSheet = state.sheet;
  if (keep) { const sh = document.querySelector(".sheet"); if (sh) { sh.style.animation = "none"; sh.scrollTop = keep; } }
  if (state.crop) cropBind();
  if (state.sheet === sheetBizInfo) mapBind();
}

/* Cierra la hoja inferior bajándola y luego aplica el cambio */
function slideDown(then) {
  const bg = document.querySelector(".sheet-bg");
  if (!bg) return then();
  bg.classList.add("closing");
  setTimeout(then, 180);
}

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

function topbar(title, back = "#/", right = "") {
  return `<header class="topbar"><a class="icon-btn" href="${back}" aria-label="Volver">${icon("back")}</a><h1>${title}</h1>${right}</header>`;
}

function bottomNav(items, active) {
  return `<nav class="bottom-nav">${items.map((i) => `
    <a href="${i.href}" class="${i.id === active ? "on" : ""}"><span class="nav-ico">${icon(i.icon)}</span>${i.label}</a>`).join("")}</nav>`;
}


/* ==========================================================
   INICIO
   ========================================================== */
function vLanding() {
  const d = D();
  const role = (href, ic, title, desc, acc = "") => `
    <a href="${href}" class="card tap role-card ${acc}">
      <div class="role-icon">${icon(ic)}</div>
      <div class="grow"><h3>${title}</h3><p class="muted small">${desc}</p></div>
      <span class="muted">›</span>
    </a>`;
  return `
    <div class="hero landing-hero" ${photo("cover", d.cover) ? `style="background-image:url('${photo("cover", d.cover)}')"` : ""}><div class="brand">
      ${logoHTML("lg landing-logo")}
      <div><h1 style="font-size:1.5rem">${d.business}</h1><p class="muted small">${d.tagline}</p></div>
    </div></div>
    <div class="screen stack">
      <div class="section-title"><h2>¿Cómo quieres ingresar?</h2></div>
      ${role("#/cliente", "scissors", "Ingreso como cliente", "Enlace público del negocio: reserva tu cita")}
      ${role("#/login/empleado", "cal", "Ingreso como empleado", "Usuario y contraseña: tu calendario y perfil", "acc")}
      ${role("#/login", "shield", "Ingreso como administrador", "Usuario y contraseña: gestiona tu negocio")}
      <p class="small muted center mt">Prototipo de alta fidelidad · datos de ejemplo</p>
    </div>`;
}

/* ==========================================================
   CLIENTE
   ========================================================== */
/* Barra superior del cliente: siempre logo + nombre del negocio,
   y la flecha atrás solo cuando hay a dónde volver */
function clientBar(back, extra = "") {
  return `<div class="client-head">
    <header class="topbar flat">
      ${back ? `<a class="icon-btn" href="${back}" aria-label="Volver">${icon("back")}</a>` : ""}
      ${logoHTML("sm")}<h1 class="biz-title">${D().business}</h1>
      ${exitBtn()}
    </header>${extra}</div>`;
}

function vCliente(step) {
  if (!step) return cHome();
  step = Number(step) || 1;
  const titles = ["", "Elige tus servicios", "Profesional y horario", "Tus datos", "¡Reserva lista!"];
  const back = step === 1 ? "#/cliente" : step === 4 ? "" : `#/cliente/${step - 1}`;
  const steps = `<div class="steps-wrap">
      <div class="steps">${[1, 2, 3, 4].map((i) => `<span class="${i <= step ? "on" : ""}"></span>`).join("")}</div>
      <p class="step-label"><span class="muted">Paso ${step} de 4 ·</span> ${titles[step]}</p>
    </div>`;
  return clientBar(back, steps + (step === 1 ? catBar() : "")) + [null, cStep1, cStep2, cStep3, cStep4][step]();
}

/* Portada del negocio: lo primero que ve el cliente con el enlace */
function cHome() {
  const d = D();
  const cover = photo("cover", d.cover);
  const maps = mapsUrl(d);
  return clientBar("") + `
    <div class="cover" ${cover ? `style="background-image:url('${cover}')"` : ""}></div>
    <div class="screen biz">
      <h1 class="biz-name">${d.business}</h1>
      <p class="biz-tag">${d.tagline}</p>
      <p class="biz-about">${d.about}</p>
      <div class="card info-list">
        <a class="info-row" href="${maps}" target="_blank" rel="noopener">
          <span class="info-ico">${icon("pin")}</span>
          <div class="grow"><b>Ubicación</b><p class="small muted">${d.address}</p></div><span class="muted">›</span></a>
        <a class="info-row" href="tel:+${d.phone}">
          <span class="info-ico">${icon("phone")}</span>
          <div class="grow"><b>Teléfono</b><p class="small muted">${fmtPhone(d.phone)}</p></div><span class="muted">›</span></a>
      </div>
      <div class="footer-space"></div>
    </div>
    <div class="footer-cta"><button class="btn" onclick="go('#/cliente/1')">${icon("cal")} Reservar servicio</button></div>`;
}

/* Filtros por categoría: van dentro de la barra fija, así no se pierden al bajar */
function catBar(sortable = false) {
  const pill = (c, cat) => `<button class="pill ${c === state.cat ? "on" : ""}" data-act="cat" data-v="${c}" ${cat ? `data-cat="${c}"` : ""}>${c}</button>`;
  return `<div class="cat-bar tabs-scroll ${sortable ? "sortable" : ""}">${pill("Todos")}${categories().map((c) => pill(c, true)).join("")}</div>`;
}

/* Tarjeta de servicio tipo naipe (2 columnas): foto arriba, datos abajo.
   La misma tarjeta se usa en el panel: ahí tocarla abre la edición. */
function foodCard(s, admin = false) {
  const on = !admin && state.cart.includes(s.id);
  const src = photo(`svc:${s.id}`, s.img);
  const clock = icon("clock").replace("<svg", '<svg style="width:12px;height:12px;vertical-align:-1px"');
  return `<div class="food-card ${on ? "selected" : ""}" data-act="${admin ? "editsvc" : "toggle"}" data-v="${s.id}">
    <div class="fc-img">
      ${src ? `<img src="${src}" alt="" loading="lazy">` : `<span class="fc-ph">${icon(CAT_ICON[s.cat] || "star")}</span>`}
      <button class="fc-info" data-act="svcinfo" data-v="${s.id}" aria-label="Ver detalle de ${s.name}">i</button>
      <span class="fc-add" aria-label="${admin ? "Editar" : on ? "Quitar" : "Agregar"}">${icon(admin ? "edit" : on ? "check" : "plus")}</span>
    </div>
    <div class="fc-text">
      <h3>${s.name}</h3>
      ${s.desc ? `<p class="fc-desc">${s.desc}</p>` : ""}
      <p class="fc-meta">${clock} ${mins(total(s))}${hasWait(s) ? ` · ${mins(waitMin(s))} espera` : ""}</p>
      <div class="fc-price">${money(s.price)}</div>
    </div>
  </div>`;
}

/* Ficha de un servicio: detalle y quiénes lo realizan */
function sheetServiceInfo(id) {
  const s = svc(id), on = state.cart.includes(id);
  const src = photo(`svc:${s.id}`, s.img);
  const pros = D().team.filter((m) => m.skills.includes(id));
  const phases = hasWait(s) ? s.phases.map((m, i) => `${i % 2 ? "espera" : "trabajo"} ${mins(m)}`).join(" · ") : "";
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div>
    ${src ? `<div class="info-photo" style="background-image:url('${src}')"></div>` : ""}
    <div class="row between mt" style="align-items:flex-start"><h2>${s.name}</h2><span class="price" style="font-size:1.1rem">${money(s.price)}</span></div>
    ${s.desc ? `<p class="muted" style="margin-top:6px;line-height:1.5">${s.desc}</p>` : ""}
    <div class="chips mt"><span class="chip primary">${icon("clock").replace("<svg", '<svg style="width:12px;height:12px"')} ${mins(total(s))}</span>
      ${phases ? `<span class="chip accent">${phases}</span>` : ""}</div>
    <div class="section-title"><h2>Lo realizan</h2><span class="small muted">${pros.length}</span></div>
    ${pros.length ? `<div class="mini-grid">${pros.map((m) => miniPro(m, { act: "profile", sub: m.role })).join("")}</div>` : '<p class="small muted">Por ahora nadie del equipo hace este servicio.</p>'}
    <div class="stack mt">
      ${location.hash.startsWith("#/admin")
        ? `<button class="btn" data-act="editsvc" data-v="${id}">${icon("edit")} Editar servicio</button>`
        : `<button class="btn ${on ? "ghost" : ""}" data-act="svcinfotoggle" data-v="${id}">${on ? "Quitar de mi reserva" : `${icon("plus")} Agregar a mi reserva`}</button>`}
    </div>
  </div></div>`;
}

/* Servicios agrupados por categoría (respeta el filtro elegido) */
function serviceGrid(admin = false) {
  const list = D().services.filter((s) => state.cat === "Todos" || s.cat === state.cat);
  return categories().filter((c) => list.some((s) => s.cat === c)).map((c) => `
    <div class="section-title"><h2>${c}</h2></div>
    <div class="food-list">${list.filter((s) => s.cat === c).map((s) => foodCard(s, admin)).join("")}</div>`).join("");
}

function cStep1() {
  const p = plan(state.cart);
  return `
    <div class="screen">
      ${serviceGrid()}
      <div class="footer-space"></div>
    </div>
    <div class="footer-cta">
      <div class="sum"><span>${state.cart.length} servicio(s) · ${mins(p.end || 0)}</span><b>${money(p.price)}</b></div>
      <button class="btn" ${state.cart.length ? "" : "disabled"} onclick="go('#/cliente/2')">Continuar</button>
    </div>`;
}

/* Línea de tiempo: trabajo (lleno), espera (rayado), pausa (vacío) */
function gantt(p, assign) {
  const pct = (v) => (v / p.end) * 100;
  return `<div class="gantt">${p.items.map(({ s, parts }) => {
    const m = member(assign[s.id]);
    return `<div class="gantt-row"><span>${s.name}<br><small class="muted">${m ? m.name.split(" ")[0] : "Sin asignar"}</small></span><div class="gantt-track">
      ${parts.map((x) => `<div class="seg ${x.work ? "" : "wait"}" style="left:${pct(x.a)}%;width:${pct(x.b - x.a)}%"></div>`).join("")}
    </div></div>`; }).join("")}
    <div class="legend"><span><i></i>Trabajo</span><span><i class="wait"></i>Espera (se hacen otros servicios)</span></div>
  </div>`;
}

/* ---------- Horarios ---------- */
const OPEN = 9 * 60, CLOSE = 20 * 60;
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const workParts = (s, start) => phaseParts(s, start).filter((x) => x.work).map((x) => [x.a, x.b]);

/* ---------- Quién atiende ----------
   Sugerencias: primero quienes pueden hacer TODO lo elegido; si nadie,
   quienes hacen más. Al elegido (principal) se le asigna todo lo que sabe;
   lo que falta lo hace otro profesional que se agrega con "+". */
function suggestions() {
  return D().team
    .map((m) => ({ m, can: state.cart.filter((id) => m.skills.includes(id)) }))
    .filter((x) => x.can.length)
    .sort((a, b) => b.can.length - a.can.length);
}
function teamPlan() {
  const sug = suggestions();
  const n = state.cart.length;
  // Opciones: quienes hacen todo; si nadie, quienes hacen la mayoría
  const full = sug.filter((x) => x.can.length === n);
  const options = full.length ? full : sug.filter((x) => sug.length && x.can.length === sug[0].can.length);
  let main = options.find((x) => x.m.id === state.who.main);
  if (!main) { main = options[0]; state.who.main = main ? main.m.id : null; }
  const assign = {};
  state.cart.forEach((id) => {
    if (main && main.m.skills.includes(id)) assign[id] = main.m.id;
    else {
      const h = member(state.who.extra[id]);
      if (h && h.skills.includes(id)) assign[id] = h.id;
    }
  });
  const missing = state.cart.filter((id) => !assign[id]);
  return { sug, options, full: full.length > 0, main: main && main.m, assign, missing };
}

/* Variantes del armado: si hay un ayudante, su parte puede ir
   en medio (en las esperas), al inicio o al final */
function variants(assign, mainId) {
  const helper = state.cart.filter((id) => assign[id] !== mainId);
  const opts = helper.length ? [{}, { first: helper }, { last: helper }] : [{}];
  const seen = new Set();
  return opts.map((o) => plan(state.cart, o))
    .filter((p) => { const k = JSON.stringify(p.items.map((x) => x.parts)); return !seen.has(k) && seen.add(k); })
    .sort((a, b) => a.end - b.end);
}

/* Horarios en que TODOS los implicados están libres en sus tramos
   de trabajo (sus esperas no cuentan). Para cada hora se usa la
   variante más corta que encaje. */
/* ---------- Recursos limitados (sillas, camillas…) ---------- */
const resList = () => D().resources || [];
const resById = (id) => resList().find((r) => r.id === id);
const svcUses = (s) => (s.uses || []).filter(resById);
// tramos ocupados de cada recurso ese día (el cliente lo ocupa también durante la espera)
function resBusy(date, skip) {
  const out = {};
  D().team.forEach((m) => apptsFor(m.id, date).filter((a) => a.key !== skip && !a.outside).forEach((a) => svcUses(a.s).forEach((r) => {
    (out[r] = out[r] || []).push([toMin(a.time), toMin(a.time) + total(a.s)]); })));
  return out;
}
// cuántos se usan a la vez como máximo dentro de [a, b)
function resPeak(list = [], a, b) {
  const pts = [a, ...list.map((x) => x[0]).filter((t) => t > a && t < b)];
  return Math.max(0, ...pts.map((t) => list.filter((x) => x[0] <= t && t < x[1]).length));
}

function freeSlots(date, assign, vars) {
  const pros = [...new Set(Object.values(assign))];
  const hours = Object.fromEntries(pros.map((id) => [id, hoursFor(member(id), date)]));
  if (!pros.length || pros.some((id) => !hours[id])) return []; // alguien no atiende ese día
  const busy = {};
  pros.forEach((id) => { busy[id] = apptsFor(id, date).flatMap((a) => workParts(a.s, toMin(a.time))); });
  const from = Math.min(...pros.map((id) => hours[id][0])), to = Math.max(...pros.map((id) => hours[id][1]));
  const now = new Date();
  const nowMin = date.toDateString() === now.toDateString() ? now.getHours() * 60 + now.getMinutes() : 0;
  const out = [];
  // cada tramo de trabajo debe caer dentro del horario de quien lo hace y sin chocar con sus citas
  const fits = (pro, a, b) => a >= hours[pro][0] && b <= hours[pro][1] && !overlaps(a, b, busy[pro]);
  const rb = resBusy(date);
  const resOk = (v, t) => v.items.every(({ s, start, end }) => svcUses(s).every((r) => resPeak(rb[r], t + start, t + end) + 1 <= resById(r).qty));
  for (let t = Math.ceil(from / 30) * 30; t + vars[0].end <= to; t += 30) {
    const p = t > nowMin && vars.find((v) => t + v.end <= to &&
      v.items.every(({ s, parts }) => parts.every((x) => !x.work || fits(assign[s.id], t + x.a, t + x.b))) && resOk(v, t));
    out.push({ time: toTime(t), ok: !!p, plan: p || null });
  }
  return out;
}

/* Itinerario con horas reales: quién hace qué y cuándo */
function itinerary(p, assign, slot) {
  const t0 = toMin(slot);
  return p.items.map(({ s, parts, start, end }) => {
    const work = parts.filter((x) => x.work);
    let detail = "";
    if (hasWait(s)) detail = parts.map((x) => `${x.work ? "Trabajo" : "Espera"} ${toTime(t0 + x.a)}–${toTime(t0 + x.b)}`).join(" · ");
    else if (work.length > 1) detail = `Se hace en ${work.length} partes: ${work.map((x) => `${toTime(t0 + x.a)}–${toTime(t0 + x.b)}`).join(" y ")}`;
    return { s, m: member(assign[s.id]), from: toTime(t0 + start), to: toTime(t0 + end), detail };
  });
}

function selDate() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + state.day); }

/* Foto (o iniciales) de un profesional; tocarla abre su tarjeta */
function avatarHTML(m, cls = "", open = false) {
  const src = photo(`emp:${m.id}`, m.photo);
  const inner = src ? `<img src="${src}" alt="">` : initials(m.name);
  const style = src ? "" : `background:${m.color}`;
  return open
    ? `<button class="avatar ${cls}" style="${style}" data-act="profile" data-v="${m.id}" aria-label="Ver perfil de ${m.name}">${inner}</button>`
    : `<div class="avatar ${cls}" style="${style}">${inner}</div>`;
}

/* Tarjeta pequeña de profesional (4 por fila). Tocarla elige;
   la "i" abre su perfil. */
function miniPro(m, { on = false, act, sub = "", miss = "", badge = "check" }) {
  const src = photo(`emp:${m.id}`, m.photo);
  return `<div class="mini-pro ${on ? "selected" : ""}" data-act="${act}" data-v="${m.id}">
    <div class="mp-photo" style="${src ? "" : `background:${m.color}`}">
      ${src ? `<img src="${src}" alt="" loading="lazy">` : `<span>${initials(m.name)}</span>`}
      <button class="mp-info" data-act="profile" data-v="${m.id}" aria-label="Ver perfil de ${m.name}">i</button>
      ${on || badge !== "check" ? `<span class="mp-badge">${icon(on ? "check" : badge)}</span>` : ""}
    </div>
    <b class="mp-name">${m.name.split(" ")[0]}</b>
    ${sub ? `<span class="mp-sub">${sub}</span>` : ""}
    ${miss ? `<span class="mp-miss">${miss}</span>` : ""}
  </div>`;
}

function cStep2() {
  if (!state.cart.length) return `<div class="screen"><p>Primero elige un servicio.</p></div>`;
  const { options, full, main, assign, missing } = teamPlan();
  const n = state.cart.length;
  // Lo que el principal no hace y quiénes pueden completarlo
  const notMain = main ? state.cart.filter((id) => !main.skills.includes(id)) : [];
  const helpers = D().team.filter((m) => main && m.id !== main.id)
    .map((m) => ({ m, can: notMain.filter((id) => m.skills.includes(id)) }))
    .filter((x) => x.can.length).sort((a, b) => b.can.length - a.can.length);
  const extras = [...new Set(state.cart.filter((id) => assign[id] && main && assign[id] !== main.id).map((id) => assign[id]))];
  const short = (id) => svc(id).name.split(/ \/| con | de /)[0];

  let schedule = "";
  if (!missing.length) {
    const vars = variants(assign, main.id);
    const today = new Date();
    const days = Array.from({ length: 10 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
    const slots = freeSlots(days[state.day], assign, vars);
    const chosen = slots.find((x) => x.time === state.slot && x.ok);
    if (!chosen) state.slot = null;
    const p = chosen ? chosen.plan : vars[0];
    state.plan = p; state.assign = assign;
    const it = state.slot ? itinerary(p, assign, state.slot) : [];
    schedule = `
      <div class="card mt">
        <div class="row between"><b>Duración total</b><span class="chip primary">${mins(p.end)}</span></div>
        ${p.saved > 0 ? `<p class="small muted" style="margin:6px 0 12px">Aprovechamos los tiempos de espera y ahorras <b style="color:var(--text)">${mins(p.saved)}</b></p>` : '<div style="height:12px"></div>'}
        ${gantt(p, assign)}
      </div>
      <div class="section-title"><h2>Día</h2><span class="small muted">${MONTHS[days[state.day].getMonth()]}</span></div>
      <div class="tabs-scroll">${days.map((d, i) => {
        const pros = [...new Set(Object.values(assign))];
        const closed = closureOn(d), off = !closed && pros.some((id) => !hoursFor(member(id), d));
        return `<button class="day ${i === state.day ? "on" : ""} ${closed || off ? "unavail" : ""}" data-act="day" data-v="${i}"><small>${i === 0 ? "Hoy" : DAYS[d.getDay()]}</small><b>${d.getDate()}</b>${closed ? "<em>Cerrado</em>" : off ? "<em>No atiende</em>" : ""}</button>`; }).join("")}</div>
      <div class="section-title"><h2>Horarios disponibles</h2><span class="small muted">${slots.filter((x) => x.ok).length} libres</span></div>
      <p class="small muted" style="margin:-4px 0 10px">${extras.length ? `Solo horarios en que ${[main, ...extras.map(member)].map((m) => m.name.split(" ")[0]).join(" y ")} están libres.` : `Horarios libres de ${main.name.split(" ")[0]}.`}</p>
      ${slots.some((x) => x.ok)
        ? `<div class="slots">${slots.map((x) => `<button class="slot ${x.ok ? "" : "off"} ${state.slot === x.time ? "on" : ""}" data-act="slot" data-v="${x.time}">${x.time}</button>`).join("")}</div>`
        : `<div class="card center muted small">${closureOn(days[state.day]) ? `El negocio está cerrado este día.`
            : [main, ...extras.map(member)].filter((m) => !hoursFor(m, days[state.day])).map((m) => `${m.name.split(" ")[0]}: ${offReason(m, days[state.day]).toLowerCase()}.`).join(" ")
            || `No hay horario en que ${extras.length ? "todos estén libres" : "esté libre"} este día.`} Prueba otro día o cambia de profesional.</div>`}
      ${it.length ? `
        <div class="section-title"><h2>Tu itinerario</h2></div>
        <div class="stack">${it.map((x) => `
          <div class="card appt"><div class="appt-time">${x.from}<br><span class="small muted">${x.to}</span></div>
            <div class="appt-body" style="border-color:${x.m ? x.m.color : "var(--line)"}"><h3>${x.s.name}</h3>
              <p class="small muted">Con ${x.m ? x.m.name : "por asignar"}</p>
              ${x.detail ? `<p class="small muted" style="margin-top:4px">${x.detail}</p>` : ""}</div></div>`).join("")}</div>` : ""}`;
  }

  const date = selDate();
  return `
    <div class="screen">
      <div class="section-title" style="margin-top:4px"><h2>¿Quién te atiende?</h2></div>
      <p class="small muted" style="margin:-4px 0 12px">${full
        ? `${options.length > 1 ? "Pueden" : "Puede"} hacerte ${n > 1 ? "todo" : "este servicio"}. Elige con quién; toca la <b>i</b> para ver su perfil.`
        : "Nadie hace todo lo que elegiste. Elige a quien hace la mayoría y agrega a otro para lo que falta."}</p>
      <div class="mini-grid">${options.map((x) => miniPro(x.m, { on: main && x.m.id === main.id, act: "main",
        sub: x.can.map(short).join(" · "),
        miss: full ? "" : `Falta: ${state.cart.filter((id) => !x.can.includes(id)).map(short).join(" · ")}` })).join("")}</div>

      ${notMain.length ? `
        <div class="section-title"><h2>Para lo que falta</h2></div>
        <p class="small muted" style="margin:-4px 0 12px">${main.name.split(" ")[0]} no hace ${notMain.map((id) => svc(id).name).join(", ")}. Agrega con + a quien lo haga.</p>
        <div class="mini-grid">${helpers.map((x) => miniPro(x.m, { on: extras.includes(x.m.id), act: "helper", badge: "plus", sub: x.can.map(short).join(" · ") })).join("") || '<p class="small muted">Nadie del equipo hace este servicio.</p>'}</div>` : ""}

      ${main ? `<div class="card who-sum mt"><b class="small">Quién te hace qué</b>
        ${[main.id, ...extras].map((id) => { const m = member(id); return `<div class="row"><span class="dot" style="background:${m.color}"></span><b>${m.name.split(" ")[0]}</b>
          <span class="small muted grow">${state.cart.filter((x) => assign[x] === id).map((x) => svc(x).name).join(", ")}</span></div>`; }).join("")}
        ${missing.length ? `<div class="row"><span class="dot" style="background:var(--warn)"></span><b style="color:var(--warn)">Falta</b><span class="small muted grow">${missing.map((x) => svc(x).name).join(", ")}</span></div>` : ""}
      </div>` : ""}
      ${missing.length ? "" : schedule}
      <div class="footer-space"></div>
    </div>
    <div class="footer-cta">
      <div class="sum"><span>${state.slot && state.plan ? `${DAYS[date.getDay()]} ${date.getDate()} · ${state.slot} a ${toTime(toMin(state.slot) + state.plan.end)}` : missing.length ? "Completa quién te atiende" : "Elige un horario"}</span><b>${money(plan(state.cart).price)}</b></div>
      <button class="btn" ${state.slot && !missing.length ? "" : "disabled"} onclick="go('#/cliente/3')">Continuar</button>
    </div>`;
}

function cStep3() {
  return `
    <div class="screen stack">
      <p class="muted small">Te enviaremos el resumen de tu reserva por WhatsApp.</p>
      <label class="field"><span>Nombre de la reserva</span>
        <input class="input" id="f-name" placeholder="Ej. ${D().clients[0]}" value="${state.name}" oninput="state.name=this.value;document.getElementById('cta3').disabled=!(state.name&&state.phone)"></label>
      <label class="field"><span>Número de WhatsApp</span>
        <div class="row"><span class="input" style="width:auto">+591</span>
        <input class="input" id="f-phone" inputmode="tel" placeholder="70000000" value="${state.phone}" oninput="state.phone=this.value;document.getElementById('cta3').disabled=!(state.name&&state.phone)"></div></label>
      <label class="field"><span>Nota (opcional)</span><textarea class="input" rows="3" placeholder="Algo que debamos saber"></textarea></label>
    </div>
    <div class="footer-cta">
      <button class="btn" id="cta3" ${state.name && state.phone ? "" : "disabled"} onclick="go('#/cliente/4')">Confirmar reserva</button>
    </div>`;
}

function waText() {
  const d = D(); const p = state.plan || plan(state.cart); const date = selDate();
  const it = itinerary(p, state.assign, state.slot || "09:00");
  return `*Reserva confirmada* en ${d.business}\n\nNombre: ${state.name || "Cliente"}\nFecha: ${DAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}\n\n${it.map((x) => `${x.from} ${x.s.name} con ${x.m ? x.m.name.split(" ")[0] : "por asignar"}`).join("\n")}\n\nTermina: ${toTime(toMin(state.slot || "09:00") + p.end)}\nTotal: ${money(p.price)}\nDirección: ${d.address}`;
}

function cStep4() {
  const p = state.plan || plan(state.cart); const date = selDate();
  const it = itinerary(p, state.assign, state.slot || "09:00");
  const wa = waLink("591" + (state.phone || "").replace(/\D/g, ""), waText());
  return `
    <div class="screen stack">
      <div class="center"><div class="success">${icon("check")}</div><h2>¡Listo, ${state.name || "te esperamos"}!</h2><p class="muted small">Enviamos este resumen desde el número del negocio</p></div>
      <div class="card ticket">
        <div class="line"><span class="muted">Fecha</span><b>${DAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}</b></div>
        <div class="line"><span class="muted">Horario</span><b>${state.slot || "--"} a ${toTime(toMin(state.slot || "09:00") + p.end)}</b></div>
        ${it.map((x) => `<div class="line"><span>${x.from} · ${x.s.name}<br><small class="muted">con ${x.m ? x.m.name : "por asignar"}</small></span><span>${money(x.s.price)}</span></div>`).join("")}
        <div class="line"><b>Total · ${mins(p.end)}</b><b>${money(p.price)}</b></div>
      </div>
      <p class="small muted">Vista previa del mensaje</p>
      <div class="wa-bubble">${waText().replace(/\*/g, "")}</div>
      <a class="btn wa" href="${wa}" target="_blank" rel="noopener">Abrir en WhatsApp</a>
      <button class="btn ghost" data-act="reset">Hacer otra reserva</button>
    </div>`;
}

/* ==========================================================
   CALENDARIO (el mismo para empleado y administrador)
   whoId = id de empleado, o null para ver a todo el equipo
   ========================================================== */
function calendarView(whoId, admin = false) {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + state.calMonth, 1);
  const y = base.getFullYear(), mo = base.getMonth();
  const daysIn = new Date(y, mo + 1, 0).getDate();
  const team = whoId ? [member(whoId)] : D().team;
  if (!state.calDay || fromKey(state.calDay).getMonth() !== mo || fromKey(state.calDay).getFullYear() !== y)
    state.calDay = dayKey(state.calMonth === 0 ? now : base);
  const sel = fromKey(state.calDay);

  let cells = "";
  for (let i = 0; i < (base.getDay() + 6) % 7; i++) cells += `<div class="cal-day empty"></div>`; // lunes primero
  let monthCount = 0;
  for (let d = 1; d <= daysIn; d++) {
    const date = new Date(y, mo, d);
    const closed = closureOn(date);
    const off = !closed && team.every((m) => !hoursFor(m, date));
    const n = team.reduce((a, m) => a + apptsFor(m.id, date).length, 0);
    const pend = n && team.some((m) => apptsFor(m.id, date).some((x) => x.outside));
    monthCount += n;
    const bsp = bizSpecialOn(date);
    const special = !closed && ((bsp && bsp.hours) || (whoId && specialOn(member(whoId), date) && specialOn(member(whoId), date).hours));
    cells += `<button class="cal-day ${dayKey(date) === state.calDay ? "on" : ""} ${dayKey(date) === dayKey(now) ? "today" : ""} ${closed ? "closed" : off ? "off" : special ? "special" : ""} ${pend ? "pend" : ""}" data-act="calday" data-v="${dayKey(date)}">
      ${d}<span class="dots">${"<i></i>".repeat(Math.min(n, 4))}</span></button>`;
  }
  return `
    <div class="row between">
      <button class="icon-btn" data-act="calmonth" data-v="-1" aria-label="Mes anterior">${icon("back")}</button>
      <div class="center"><h2 style="text-transform:capitalize">${MONTHS[mo]} ${y}</h2><span class="small muted">${monthCount} reservas</span></div>
      <button class="icon-btn" data-act="calmonth" data-v="1" aria-label="Mes siguiente" style="transform:scaleX(-1)">${icon("back")}</button>
    </div>
    <div class="card mt">
      <div class="cal-head">${WEEK_ORDER.map((i) => `<span>${DAYS[i][0]}</span>`).join("")}</div>
      <div class="cal-grid">${cells}</div>
      <div class="cal-legend"><span><i class="dot-r"></i>Reservas</span><span><i class="sq-off"></i>${whoId ? "No trabaja" : "Nadie trabaja"}</span><span><i class="sq-closed"></i>Cerrado</span><span><i class="sq-special"></i>Horario especial</span></div>
    </div>
    ${dayPanel(sel, whoId, admin)}
    ${whoId ? specialsCard(member(whoId)) : ""}`;
}

/* Agenda de un día: citas y espacios libres */
function apptRow(m, x) {
  return `<div class="tl-row tap-appt" data-act="appt" data-v="${x.a.key}"><span class="tl-time">${x.a.time}<br><small>${toTime(x.to)}</small></span>
    <div class="tl-body ${x.a.outside ? "conflict" : ""}" style="border-color:${x.a.outside ? "var(--warn)" : m.color}"><b>${x.a.s.name}</b><small>${x.a.client} · ${mins(total(x.a.s))}</small>
    ${x.a.attend === "si" ? `<span class="chip accent">✓ Asistió</span>` : x.a.attend === "no" ? `<span class="chip warn">✕ No asistió</span>` : ""}
    ${x.a.outside ? `<span class="chip warn">Fuera de horario · reprogramar</span>` : hasWait(x.a.s) ? `<span class="chip accent">${mins(waitMin(x.a.s))} de espera libre</span>` : ""}</div><span class="tl-go">›</span></div>`;
}
function timeline(m, date) {
  const h = hoursFor(m, date);
  const appts = apptsFor(m.id, date).map((a) => ({ a, from: toMin(a.time), to: toMin(a.time) + total(a.s) }));
  if (!h) return `<div class="tl-off">${offReason(m, date)}</div>${appts.map((x) => apptRow(m, x)).join("")}`;
  const work = appts.filter((x) => !x.a.outside).flatMap((x) => workParts(x.a.s, x.from)).sort((p, q) => p[0] - q[0]);
  const gaps = []; let t = h[0];
  work.forEach(([a, b]) => { if (a > t) gaps.push([t, a]); t = Math.max(t, b); });
  if (t < h[1]) gaps.push([t, h[1]]);
  const rows = [
    ...appts.map((x) => ({ at: x.from, html: apptRow(m, x) })),
    ...gaps.filter(([a, b]) => b - a >= 15).map(([a, b]) => {
      const inWait = appts.some((x) => a >= x.from && b <= x.to);
      return { at: a + 0.5, html: `
      <div class="tl-row"><span class="tl-time">${toTime(a)}<br><small>${toTime(b)}</small></span>
        <div class="tl-body free"><b>Libre</b><small>${mins(b - a)}${inWait ? " · durante una espera" : ""}</small></div></div>` };
    }),
  ].sort((p, q) => p.at - q.at);
  const sp = specialOn(m, date);
  return `<div class="tl-hours small muted">${sp && sp.hours ? `<span class="chip warn">Horario especial</span> ` : ""}Trabaja ${toTime(h[0])} a ${toTime(h[1])}</div>${rows.map((r) => r.html).join("")}`;
}

function dayPanel(date, whoId, admin) {
  const closed = closureOn(date);
  const team = whoId ? [member(whoId)] : D().team;
  const count = team.reduce((a, m) => a + apptsFor(m.id, date).length, 0);
  const isPast = dayKey(date) < dayKey(new Date());
  let html = `<div class="section-title"><h2>${DAY_NAMES[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}</h2><span class="small muted">${count} citas</span></div>`;
  const bsp = bizSpecialOn(date);
  const pend = team.reduce((a, m) => a + apptsFor(m.id, date).filter((x) => x.outside).length, 0);
  if (pend) html += `<div class="card warn-card small"><b>${pend} cita${pend > 1 ? "s" : ""} por reprogramar.</b> Quedaron fuera del horario: comunícate con ${pend > 1 ? "los clientes" : "el cliente"} y muévelas o elimínalas.</div>`;
  if (closed) html += `<div class="card closed-card"><b>Negocio cerrado</b><p class="small">Nadie atiende y no se ofrecen horarios a clientes</p></div>`;
  else if (bsp && bsp.hours) html += `<div class="card warn-card small"><b>Horario especial del negocio:</b> ${bsp.hours[0]} a ${bsp.hours[1]}</div>`;
  if (whoId) {
    const m = member(whoId);
    html += `<div class="card">${timeline(m, date)}</div>`;
    if (!closed && !isPast) html += `<button class="btn ghost mt" data-act="dayedit" data-v="${dayKey(date)}">${icon("clock")} ${admin ? `Cambiar horario de ${m.name.split(" ")[0]}` : "Cambiar horario de este día"}</button>`;
  } else {
    const rb = resBusy(date);
    if (resList().length && !closed && Object.keys(rb).length) html += `<div class="card"><b class="small">Recursos limitados</b>
      <p class="small muted">Máximo en uso a la vez este día</p><div class="chips mt">${resList().map((r) => {
      const used = resPeak(rb[r.id], 0, 24 * 60);
      return `<span class="chip ${used >= r.qty ? "warn" : "accent"}">${r.name}: ${used} de ${r.qty}</span>`; }).join("")}</div></div>`;
    const lanes = closed ? team.filter((m) => apptsFor(m.id, date).length) : team;
    if (lanes.length) html += `<div class="stack mt">${lanes.map((m) => `
      <div class="card lane" style="--c:${m.color}">
        <div class="row">${avatarHTML(m, "sm", true)}<div class="grow"><b>${m.name}</b></div></div>
        <div class="mt">${timeline(m, date)}</div>
      </div>`).join("")}</div>`;
    if (admin && !isPast) html += `<button class="btn ghost mt" data-act="bizday" data-v="${dayKey(date)}">${icon("clock")} Cambiar horario del negocio</button>`;
  }
  return html;
}

/* Horario semanal: de un empleado, o el horario de atención del negocio (m = null) */
function weekList(m) {
  const biz = !m, sc = biz ? D().hours || {} : m.schedule || {};
  return `<div class="week-list">${WEEK_ORDER.map((i) => { const h = sc[i], closed = !biz && !bizWeek(i);
      return `<div class="row between"><span>${DAY_NAMES[i]}</span><span class="${h && !closed ? "" : "muted"}">${closed ? "Negocio cerrado" : h ? `${h[0]} – ${h[1]}` : biz ? "Cerrado" : "No trabaja"}</span></div>`; }).join("")}</div>`;
}
function weekCard(m) {
  const biz = !m, sc = biz ? D().hours || {} : m.schedule || {};
  return `<div class="card mt">
    <div class="row between"><b>${biz ? "Horario de atención" : "Horario semanal"}</b>
      <button class="edit-fab sm" data-act="editweek" data-v="${biz ? "_biz" : m.id}" aria-label="Editar horario">${icon("edit")}</button></div>
    ${biz ? `<p class="small muted" style="margin-top:4px">Horario general del negocio. Nadie del equipo puede trabajar fuera de él.</p>` : ""}
    <div class="week-list">${WEEK_ORDER.map((i) => { const h = sc[i], closed = !biz && !bizWeek(i);
      return `<div class="row between"><span>${DAY_NAMES[i]}</span><span class="${h && !closed ? "" : "muted"}">${closed ? "Negocio cerrado" : h ? `${h[0]} – ${h[1]}` : biz ? "Cerrado" : "No trabaja"}</span></div>`; }).join("")}</div>
  </div>`;
}

/* Detalle de una cita: cliente, contacto y servicio */
function sheetAppt() {
  const a = findAppt(state.apptRef);
  if (!a) return "";
  const date = fromKey(a.date), m = a.member, from = toMin(a.time), first = a.client.split(" ")[0];
  const visits = clientVisits(a.client);
  const when = `${DAY_NAMES[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
  const msg = `Hola ${first}, te recordamos tu cita en ${D().business} el ${when.toLowerCase()} a las ${a.time}: ${a.s.name} con ${m.name.split(" ")[0]}.`;
  const why = !hoursFor(m, date) ? offReason(m, date).toLowerCase() : `${m.name.split(" ")[0]} atiende de ${toTime(hoursFor(m, date)[0])} a ${toTime(hoursFor(m, date)[1])}`;
  return `<div class="sheet-bg" data-act="close"><div class="sheet appt-sheet">
    <div class="grab"></div>
    <button class="edit-fab" data-act="apptedit" aria-label="Editar cita">${icon("edit")}</button>
    <div class="row">
      <div class="avatar lg" style="background:var(--soft);color:var(--text)">${initials(a.client)}</div>
      <div class="grow"><h2>${a.client}</h2>
        <p class="small muted">${visits > 1 ? `Cliente frecuente · ${visits} visitas` : "Primera visita"}</p></div>
    </div>
    ${a.outside ? `<div class="card mt warn-card small"><b>Fuera de horario:</b> ${why}. Escríbele al cliente para reprogramar y luego mueve la cita con el lápiz.</div>` : ""}
    ${a.phone ? `<div class="card mt info-list">
      <a class="info-row" href="${waLink(a.phone, msg)}" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp a ${a.client}">
        <span class="info-ico">${icon("phone")}</span>
        <div class="grow"><b>Teléfono</b><p class="small muted">${fmtPhone(a.phone)}</p></div>
        <span class="wa-mini" title="Escribir por WhatsApp">${WA_ICON}</span></a>
    </div>` : ""}
    <div class="card mt ticket">
      <div class="line"><span class="muted">Fecha</span><b>${when}</b></div>
      <div class="line"><span class="muted">Horario</span><b>${a.time} a ${toTime(from + total(a.s))}</b></div>
      <div class="line"><span class="muted">Servicio</span><b>${a.s.name}</b></div>
      <div class="line"><span class="muted">Duración</span><b>${mins(total(a.s))}</b></div>
      ${hasWait(a.s) ? `<div class="line"><span class="muted">Fases</span><span style="text-align:right">${phaseParts(a.s, from).map((x) => `${x.work ? "Trabajo" : "Espera"} ${toTime(x.a)}–${toTime(x.b)}`).join("<br>")}</span></div>` : ""}
      <div class="line"><span class="muted">Profesional</span><span class="row" style="gap:8px">${avatarHTML(m, "xs")}<b>${m.name}</b></span></div>
      <div class="line"><span class="muted">Precio</span><b>${money(a.s.price)}</b></div>
    </div>
    <div class="card mt"><b>¿Asistió el cliente?</b>
      ${a.date <= dayKey(new Date()) ? `<div class="seg-switch mt">
        <button class="${a.attend === "si" ? "on" : ""}" data-act="attend" data-v="si">✓ Asistió</button>
        <button class="${a.attend === "no" ? "on" : ""}" data-act="attend" data-v="no">✕ No asistió</button></div>
        <p class="small muted" style="margin-top:6px">${a.attend === "no" ? "No se cuenta en los ingresos." : a.attend ? "Queda registrado en su historial." : "Márcalo cuando termine la cita."}</p>`
        : `<p class="small muted" style="margin-top:4px">Podrás marcarlo el día de la cita.</p>`}</div>
    ${state.apptDel ? `<div class="card mt warn-card"><b>¿Eliminar esta cita?</b><p class="small">Se quita de la agenda y ese horario vuelve a quedar libre. Recuerda avisarle a ${first}.</p>
      <div class="row mt" style="gap:8px"><button class="btn sm grow" data-act="apptdelok">Sí, eliminar</button><button class="btn sm ghost grow" data-act="apptdel" data-v="no">No</button></div></div>`
      : `<button class="btn ghost mt danger-txt" data-act="apptdel">${icon("trash")} Eliminar cita</button>`}
  </div></div>`;
}

/* Horas de media en media hora para una cita manual: libre solo si el
   servicio entero cabe en el horario del profesional, sin chocar con sus
   citas ni pasarse de los recursos limitados (y no en el pasado). */
function apptTimes(x) {
  const m = member(x.member), s = svc(x.sid);
  if (!m || !s || !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return [];
  const date = fromKey(x.date), h = hoursFor(m, date);
  if (!h) return [];
  const busy = apptsFor(m.id, date).filter((a) => a.key !== x.key && !a.outside).flatMap((a) => workParts(a.s, toMin(a.time)));
  const rb = resBusy(date, x.key), now = new Date();
  const nowMin = x.date === dayKey(now) ? now.getHours() * 60 + now.getMinutes() : x.date < dayKey(now) ? 24 * 60 : 0;
  const out = [];
  for (let t = Math.ceil(h[0] / 30) * 30; t < h[1]; t += 30) {
    const ok = t >= nowMin && t + total(s) <= h[1] && !workParts(s, t).some(([a, b]) => overlaps(a, b, busy)) &&
      svcUses(s).every((r) => resPeak(rb[r], t, t + total(s)) + 1 <= resById(r).qty);
    out.push({ time: toTime(t), ok });
  }
  return out;
}

/* Editar una cita: cliente, servicio, profesional, fecha y hora */
function sheetApptEdit() {
  const x = state.apptDraft, s = svc(x.sid), isNew = !x.key, me = member(x.member);
  const pros = D().team.filter((m) => m.skills.includes(x.sid) || m.id === x.member);
  const times = apptTimes(x), date = /^\d{4}-\d{2}-\d{2}$/.test(x.date) ? fromKey(x.date) : null;
  const svcs = x.lock ? D().services.filter((o) => me.skills.includes(o.id) || o.id === x.sid) : D().services;
  const inp = (f) => `oninput="state.apptDraft.${f}=this.value"`;
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>${isNew ? "Nueva cita" : "Editar cita"}</h2>
    ${isNew ? `<p class="small muted" style="margin-top:4px">Cita rápida: un servicio, quién lo hace y a qué hora.</p>` : ""}
    <div class="stack mt">
      <label class="field"><span>Cliente</span><input class="input" value="${x.client}" placeholder="Nombre del cliente" ${inp("client")}></label>
      <label class="field"><span>Teléfono${isNew ? " (opcional)" : ""}</span><input class="input" inputmode="tel" value="${x.phone}" placeholder="Ej. 591 7xxxxxxx" ${inp("phone")}></label>
      <label class="field"><span>Servicio</span><select class="input" onchange="state.apptDraft.sid=this.value; render()">
        ${svcs.map((o) => `<option value="${o.id}" ${o.id === x.sid ? "selected" : ""}>${o.name} · ${mins(total(o))}</option>`).join("")}</select></label>
      ${x.lock ? "" : `<div><b class="small">Profesional</b><div class="chips mt">${pros.map((m) => `<button class="pill who ${m.id === x.member ? "on" : ""}" data-act="apptpro" data-v="${m.id}">${avatarHTML(m, "xs")}${m.name.split(" ")[0]}</button>`).join("")}</div>
        ${me && !me.skills.includes(x.sid) ? `<p class="small muted mt">${me.name.split(" ")[0]} no tiene asignado este servicio.</p>` : ""}</div>`}
      <label class="field"><span>Fecha</span><input class="input" type="date" min="${dayKey(new Date())}" value="${x.date}" onchange="state.apptDraft.date=this.value; render()"></label>
      <div><b class="small">Hora</b> <span class="small muted">· dura ${mins(total(s))}</span>
        ${!date ? `<p class="small muted mt">Elige una fecha</p>`
          : !hoursFor(me, date) ? `<div class="card mt center muted small">${me.name.split(" ")[0]}: ${offReason(me, date).toLowerCase()}</div>`
          : times.some((t) => t.ok) ? `<div class="slots mt">${times.map((t) => `<button class="slot ${t.ok ? "" : "off"} ${x.time === t.time ? "on" : ""}" data-act="appttime" data-v="${t.time}">${t.time}</button>`).join("")}</div>`
          : `<div class="card mt center muted small">No quedan horas libres ese día para este servicio</div>`}
      </div>
      <button class="btn" data-act="apptsave">${isNew ? "Agendar cita" : "Guardar cambios"}</button>
      <button class="btn ghost" data-act="close">Cancelar</button>
    </div></div></div>`;
}

/* Próximos días especiales (en el calendario) */
function specialsCard(m) {
  const list = (m.daysOff || []).filter((o) => o.date >= dayKey(new Date())).sort((a, b) => a.date.localeCompare(b.date));
  if (!list.length) return "";
  return `<div class="card mt"><b>Próximos días especiales</b>
    <div class="week-list">${list.map((o) => { const d = fromKey(o.date);
      return `<div class="row between"><span>${DAY_NAMES[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}</span><span class="${o.hours ? "" : "muted"}">${o.hours ? `${o.hours[0]} – ${o.hours[1]}` : "No trabaja"}</span></div>`; }).join("")}</div></div>`;
}

function sheetWeek() {
  const m = state.week, biz = m.id === "_biz";
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>${biz ? "Horario de atención" : `Horario de ${m.name.split(" ")[0]}`}</h2>
    <p class="small muted" style="margin-top:4px">${biz ? "Días y horas en que abre el negocio. Si cierras un día, nadie del equipo trabaja ese día." : "Días y horas en que atiende cada semana, dentro del horario de atención del negocio."}</p>
    <div class="stack mt">${weekRows(m.schedule, biz, "state.week.schedule")}
      <button class="btn" data-act="saveweek">Guardar horario</button>
    </div></div></div>`;
}
function weekRows(schedule, biz, path) {
  return WEEK_ORDER.map((i) => {
      const h = schedule[i], b = bizWeek(i), locked = !biz && !b;
      const lim = !biz && b ? `min="${b[0]}" max="${b[1]}"` : "";
      return `<div class="card row week-row ${locked ? "locked" : ""}">
        ${locked ? `<span class="toggle" aria-hidden="true"></span>` : `<button class="toggle ${h ? "on" : ""}" data-act="weekday" data-v="${i}" aria-label="${DAY_NAMES[i]}"></button>`}
        <b class="grow week-name">${DAY_NAMES[i]}</b>
        ${locked ? `<span class="muted small">Negocio cerrado</span>`
          : h ? `<div class="week-times"><input class="input" type="time" ${lim} value="${h[0]}" onchange="${path}[${i}][0]=this.value">
               <span class="muted">a</span>
               <input class="input" type="time" ${lim} value="${h[1]}" onchange="${path}[${i}][1]=this.value"></div>`
             : `<span class="muted small">${biz ? "Cerrado" : "No trabaja"}</span>`}
        ${!biz && b ? `<small class="week-hint">El negocio abre de ${b[0]} a ${b[1]}</small>` : ""}
      </div>`; }).join("");
}

function finishWeek() {
  const back = state.prevSheet; state.prevSheet = null; state.week = null;
  if (back) { state.sheet = back; render(); } else slideDown(() => { state.sheet = null; render(); });
}

/* Cambiar el horario de un solo día: no trabaja, u horas distintas */
function sheetDay() {
  const x = state.special, date = fromKey(x.date), m = member(x.who);
  const normal = (m.schedule || {})[date.getDay()];
  const affected = apptsFor(m.id, date).length;
  const bz = bizDay(date);
  if (!bz) return `<div class="sheet-bg" data-act="close"><div class="sheet"><div class="grab"></div>
    <h2>${DAY_NAMES[date.getDay()]} ${date.getDate()}</h2>
    <div class="card mt center muted">El negocio no abre este día. Para trabajarlo, primero el negocio debe abrir ese día.</div>
    <button class="btn ghost mt" data-act="close">Entendido</button></div></div>`;
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div>
    <h2>Horario del ${DAY_NAMES[date.getDay()].toLowerCase()} ${date.getDate()}</h2>
    <p class="small muted" style="margin-top:4px">${m.name} · horario normal: ${normal ? `${normal[0]} a ${normal[1]}` : "no trabaja"}. Negocio: ${bz[0]} a ${bz[1]}. Este cambio es solo para este día.</p>
    <div class="seg-switch mt">
      <button class="${x.mode === "hours" ? "on" : ""}" data-act="daymode" data-v="hours">Trabaja</button>
      <button class="${x.mode === "off" ? "on" : ""}" data-act="daymode" data-v="off">No trabaja</button>
    </div>
    ${x.mode === "hours" ? `
      <div class="row mt"><label class="field grow"><span>Entra</span><input class="input" type="time" min="${bz[0]}" max="${bz[1]}" value="${x.from}" onchange="state.special.from=this.value"></label>
        <label class="field grow"><span>Sale</span><input class="input" type="time" min="${bz[0]}" max="${bz[1]}" value="${x.to}" onchange="state.special.to=this.value"></label></div>`
      : `<div class="card mt center muted">${m.name.split(" ")[0]} no trabajará este día y no se ofrecerán horarios con ${m.name.split(" ")[0]}.</div>`}
    ${affected ? `<div class="card mt warn-card small">Hay ${affected} cita(s) ese día. No se borran: las que queden fuera del horario se marcan para que las reprogrames.</div>` : ""}
    <div class="stack mt">
      <button class="btn" data-act="savedaysp">Guardar</button>
      ${specialOn(m, date) ? `<button class="btn ghost" data-act="cleardaysp">Volver a su horario normal</button>` : ""}
    </div>
  </div></div>`;
}

/* Cambiar el horario del negocio un solo día (feriado, evento…): abre con otras horas o cierra */
function sheetBizDay() {
  const x = state.closing, date = fromKey(x.date), normal = bizWeek(date.getDay());
  const affected = D().team.reduce((a, m) => a + apptsFor(m.id, date).length, 0);
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div>
    <h2>Negocio · ${DAY_NAMES[date.getDay()].toLowerCase()} ${date.getDate()}</h2>
    <p class="small muted" style="margin-top:4px">Horario normal: ${normal ? `${normal[0]} a ${normal[1]}` : `cerrado los ${dayPlural(date.getDay())}`}. Este cambio es para todo el negocio y solo para este día: nadie del equipo trabaja fuera de él.</p>
    <div class="seg-switch mt">
      <button class="${x.mode === "hours" ? "on" : ""}" data-act="bizdaymode" data-v="hours">Abre</button>
      <button class="${x.mode === "off" ? "on" : ""}" data-act="bizdaymode" data-v="off">Cerrado</button>
    </div>
    ${x.mode === "hours" ? `
      <div class="row mt"><label class="field grow"><span>Abre</span><input class="input" type="time" value="${x.from}" onchange="state.closing.from=this.value"></label>
        <label class="field grow"><span>Cierra</span><input class="input" type="time" value="${x.to}" onchange="state.closing.to=this.value"></label></div>`
      : `<div class="card mt center muted">Nadie atiende este día y no se ofrecen horarios a clientes.</div>`}
    ${affected ? `<div class="card mt warn-card small">Hay ${affected} cita(s) ese día. No se borran: las que queden fuera del horario se marcan para que las reprogrames.</div>` : ""}
    <div class="stack mt">
      <button class="btn" data-act="savebizday">Guardar</button>
      ${bizSpecialOn(date) ? `<button class="btn ghost" data-act="clearbizday">Volver al horario normal</button>` : ""}
    </div>
  </div></div>`;
}

/* ==========================================================
   EMPLEADO
   ========================================================== */
function vEmpleado(tab = "mes") {
  const m = member(state.empId) || D().team[0];
  const now = new Date();
  const nav = bottomNav([
    { id: "mes", href: "#/empleado/mes", icon: "cal", label: "Mi calendario" },
    { id: "hoy", href: "#/empleado/hoy", icon: "today", label: "Hoy" },
    { id: "perfil", href: "#/empleado/perfil", icon: "user", label: "Perfil" },
  ], tab);
  const header = `
    <header class="topbar">${avatarHTML(m, "", true)}
      <div class="grow"><b>${m.name}</b><p class="small muted">${D().business}</p></div>
      ${tab !== "perfil" ? `<button class="icon-btn" data-act="apptnew" aria-label="Nueva cita">${icon("plus")}</button>` : ""}${exitBtn()}</header>`;

  if (tab === "hoy") {
    return header + `<div class="screen">${dayPanel(now, m.id, false)}</div>` + nav;
  }
  if (tab === "perfil") {
    return header + `<div class="screen stack">
      <div class="card stack center profile-card">
        <button class="edit-fab" data-act="editself" data-v="${m.id}" aria-label="Editar perfil">${icon("edit")}</button>
        ${avatarHTML(m, "lg center-av")}
        <div><h2>${m.name}</h2><p class="muted">${m.role}</p></div>
        ${m.bio ? `<p class="small" style="line-height:1.5">${m.bio}</p>` : `<p class="small muted">Aún no tienes descripción. Cuéntales a tus clientes lo que mejor sabes hacer.</p>`}
        <div class="profile-sec"><b>Servicios que realizo</b>
          <div class="chips mt">${m.skills.map((id) => svc(id)).filter(Boolean).map((s) => `<span class="chip primary">${s.name}</span>`).join("")}</div>
          <p class="small muted mt">Los servicios los asigna el administrador.</p></div>
        <div class="profile-sec"><b>Tu acceso</b>
          <p class="small muted" style="margin-top:4px">Ingresas con tu correo o tu teléfono. Para cambiarlos, pídeselo al administrador.</p>
          <div class="week-list"><div class="row between"><span>Correo</span><span>${m.email || "—"}</span></div>
            <div class="row between"><span>Teléfono</span><span>${m.phone ? fmtPhone(m.phone) : "—"}</span></div></div></div>
      </div>
      <div class="card profile-card">
        <button class="edit-fab" data-act="editweek" data-v="${m.id}" aria-label="Editar horario">${icon("edit")}</button>
        <b>Horario semanal</b>
        <p class="small muted" style="margin-top:4px">Días y horas en que atiendes cada semana</p>
        ${weekList(m)}
      </div>
    </div>` + nav;
  }
  return header + `<div class="screen">${calendarView(m.id, false)}</div>` + nav;
}

/* ==========================================================
   ADMIN · LOGIN
   ========================================================== */
const bizSlug = () => "elfilo";
const findByLogin = (u) => { const t = String(u || "").trim().toLowerCase(), ph = normPhone(t);
  return D().team.find((m) => (m.email && m.email === t) || (ph.length >= 11 && m.phone === ph)); };

function vLogin(sub) {
  if (sub === "empleado") return vLoginEmp();
  return `
    <div class="screen login-wrap stack">
      <a class="icon-btn" href="#/">${icon("back")}</a>
      <div style="margin-top:20px">${logoHTML()}</div>
      <h1 style="font-size:1.8rem">Panel del negocio</h1>
      <p class="muted">Ingresa con tu usuario y contraseña</p>
      <label class="field mt"><span>Usuario</span><input class="input" value="admin@${bizSlug()}.bo"></label>
      <label class="field"><span>Contraseña</span><input class="input" type="password" value="demo1234"></label>
      <button class="btn mt" onclick="go('#/admin/inicio')">Ingresar</button>
      <button class="btn ghost" onclick="toast('Te enviamos un enlace de recuperación')">Olvidé mi contraseña</button>
    </div>`;
}

/* Ingreso del empleado (simulado): elige quién eres para probar */
function vLoginEmp() {
  const team = D().team, sel = member(state.loginEmp);
  return `
    <div class="screen login-wrap stack">
      <a class="icon-btn" href="#/">${icon("back")}</a>
      <div style="margin-top:20px">${logoHTML()}</div>
      <h1 style="font-size:1.8rem">Ingreso del equipo</h1>
      <p class="muted">Ingresa con tu correo o tu teléfono y la contraseña que te llegó por WhatsApp y correo</p>
      <div class="card mt"><b>Cuentas de prueba</b><p class="small muted">Solo en el prototipo: toca a alguien para llenar sus datos</p>
        <div class="login-team mt">${team.map((m) => `
          <button class="login-emp ${sel && sel.id === m.id ? "on" : ""}" data-act="loginpick" data-v="${m.id}">
            ${avatarHTML(m, "")}<b>${m.name.split(" ")[0]}</b><span class="small muted">${m.role}</span></button>`).join("")}</div></div>
      <label class="field"><span>Correo o teléfono</span><input class="input" id="empUser" value="${sel ? sel.email || "" : ""}" placeholder="nombre@correo.com o 70000000"></label>
      <label class="field"><span>Contraseña</span><input class="input" type="password" value="${sel ? "demo1234" : ""}"></label>
      <button class="btn mt" data-act="loginemp">Ingresar</button>
      <button class="btn ghost" onclick="toast('Te enviamos un enlace de recuperación')">Olvidé mi contraseña</button>
    </div>`;
}

/* ==========================================================
   ADMIN · PANEL
   ========================================================== */
function vAdmin(tab = "inicio") {
  const nav = bottomNav([
    { id: "inicio", href: "#/admin/inicio", icon: "home", label: "Inicio" },
    { id: "agenda", href: "#/admin/agenda", icon: "cal", label: "Agenda" },
    { id: "servicios", href: "#/admin/servicios", icon: "list", label: "Servicios" },
    { id: "equipo", href: "#/admin/equipo", icon: "users", label: "Equipo" },
    { id: "perfil", href: "#/admin/perfil", icon: "store", label: "Perfil" },
    { id: "mas", href: "#/admin/mas", icon: "more", label: "Más" },
  ], tab);
  const views = { inicio: aInicio, agenda: aAgenda, servicios: aServicios, equipo: aEquipo, perfil: aPerfil, mas: aMas };
  return (views[tab] || aInicio)() + nav;
}

const adminHeader = (title, right = "") => `
  <header class="topbar">${logoHTML("sm")}
  <h1>${title}</h1>${right}${exitBtn()}</header>`;

function aInicio() {
  const d = D(); const now = new Date();
  const todays = d.team.flatMap((m) => apptsFor(m.id, now)).sort((a, b) => a.time.localeCompare(b.time));
  const income = todays.reduce((a, x) => a + x.s.price, 0);
  return adminHeader(d.business, `<button class="icon-btn bell" data-act="notifs" aria-label="Notificaciones">${icon("bell")}${state.notifSeen ? "" : `<span class="bell-dot"></span>`}</button>`) + `
    <div class="screen">
      <p class="muted small">Hola, hoy es ${DAYS[now.getDay()]} ${now.getDate()} de ${MONTHS[now.getMonth()]}</p>
      <div class="kpis mt">
        <div class="card kpi hl"><span class="small muted">Reservas hoy</span><div class="val">${todays.length}</div></div>
        <div class="card kpi"><span class="small muted">Ingreso estimado</span><div class="val">${money(income)}</div></div>
      </div>

      <div class="section-title"><h2>Clientes que deberían volver</h2></div>
      <div class="stack">${d.returning.map((r) => `
        <div class="card row"><div class="avatar" style="background:var(--soft);color:var(--text)">${initials(r.name)}</div>
          <div class="grow"><b>${r.name}</b><p class="small muted">${r.service} · hace ${r.days} días</p></div>
          <a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(r.phone, `Hola ${r.name.split(" ")[0]}, ya toca tu ${r.service.toLowerCase()} en ${d.business}. ¿Te reservamos?`)}">Avisar</a>
        </div>`).join("")}</div>

      <div class="section-title"><h2>Próximas citas</h2><a class="small muted" href="#/admin/agenda">Ver agenda ›</a></div>
      <div class="stack">${todays.slice(0, 4).map((a) => `
        <div class="card appt"><div class="appt-time">${a.time}</div>
          <div class="appt-body" style="border-color:${a.member.color}"><h3>${a.s.name}</h3><p class="small muted">${a.client} · con ${a.member.name.split(" ")[0]}</p></div></div>`).join("") || '<div class="card muted center">Sin citas hoy</div>'}</div>
    </div>`;
}

/* Notificaciones del dueño: recordatorio de pago y estadísticas del mes */
function sheetNotifs() {
  const now = new Date(), next = MONTHS[(now.getMonth() + 1) % 12], prev = MONTHS[(now.getMonth() + 11) % 12];
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>Notificaciones</h2>
    <div class="stack mt">
      <div class="card notif"><span class="notif-ico warn">${icon("bell")}</span>
        <div class="grow"><b>Recuerda pagar tu suscripción</b>
          <p class="small muted">Plan Profesional · Bs 150. Vence el 1 de ${next}. Si no se registra el pago, el enlace de reservas queda en pausa.</p>
          <button class="btn sm mt" onclick="toast('Pago con QR (próximamente)')">Pagar con QR</button></div></div>
      <div class="card notif"><span class="notif-ico">${icon("cal")}</span>
        <div class="grow"><b>Tus estadísticas de ${prev} están listas</b>
          <p class="small muted">Ya puedes ver cómo te fue el mes pasado: reservas, ingresos y servicios más pedidos.</p></div></div>
    </div></div></div>`;
}

function aAgenda() {
  const d = D();
  const who = state.agWho === "all" || !member(state.agWho) ? null : state.agWho;
  const filters = `<div class="tabs-scroll agenda-filter">
    <button class="pill ${who ? "" : "on"}" data-act="agwho" data-v="all">Todos</button>
    ${d.team.map((m) => `<button class="pill who ${who === m.id ? "on" : ""}" data-act="agwho" data-v="${m.id}">${avatarHTML(m, "xs")}${m.name.split(" ")[0]}</button>`).join("")}
  </div>`;
  return `<div class="client-head"><header class="topbar flat">${logoHTML("sm")}<h1>Agenda</h1>
      <button class="icon-btn" data-act="apptnew" aria-label="Nueva cita manual">${icon("plus")}</button>${exitBtn()}</header>
      <div style="padding:0 18px 12px">${filters}</div></div>
    <div class="screen">${calendarView(who, true)}</div>`;
}

function aServicios() {
  return `<div class="client-head">
      <header class="topbar flat">${logoHTML("sm")}<h1>Catálogo</h1>
        <button class="icon-btn" data-act="newsvc" aria-label="Nuevo servicio">${icon("plus")}</button>${exitBtn()}</header>
      ${catBar(true)}
    </div>
    <div class="screen">
      <p class="small muted">Así ven tus clientes el catálogo. Toca un servicio para editarlo o cambiar su foto. Para ordenar las categorías, mantén presionado un filtro y arrástralo.</p>
      ${serviceGrid(true)}
    </div>`;
}

/* Formulario de servicio. Trabaja sobre state.draft para que agregar
   fases o marcar incompatibles no borre lo ya escrito. */
function sheetService() {
  const s = state.draft, isNew = !svc(s.id);
  const key = `svc:${isNew ? "_nuevo" : s.id}`;
  const src = photo(key, s.img);
  const others = D().services.filter((x) => x.id !== s.id);
  const inp = (field, extra = "") => `oninput="state.draft.${field}=this.value" ${extra}`;
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>${isNew ? "Nuevo servicio" : "Editar servicio"}</h2>
    <div class="stack mt">
      <label class="upload" ${src ? `style="background-image:url('${src}')"` : ""}>
        <input type="file" accept="image/*" data-upload="${key}" hidden>
        <span class="upload-btn">${icon("camera")} ${src ? "Cambiar foto" : "Subir foto"}</span>
      </label>
      <label class="field"><span>Nombre</span><input class="input" placeholder="Ej. Uñas acrílicas" value="${s.name}" ${inp("name")}></label>
      <label class="field"><span>Descripción</span><textarea class="input" rows="2" placeholder="Qué incluye el servicio" ${inp("desc")}>${s.desc || ""}</textarea></label>
      <label class="field"><span>Precio (Bs)</span><input class="input" inputmode="numeric" placeholder="150" value="${s.price || ""}" ${inp("price")}></label>
      <div class="field"><span>Categoría</span>
        <div class="chips">${sheetCats().map((c) => `<span class="pill cat-pill ${c === s.cat ? "on" : ""}">
          <button data-act="svccat" data-v="${c}">${c}</button><button class="x" data-act="delcat" data-v="${c}" aria-label="Borrar categoría ${c}">✕</button></span>`).join("")}</div>
        <div class="row mt" style="gap:8px"><input class="input grow" id="newCat" placeholder="Nueva categoría" onkeydown="if(event.key==='Enter'){actions.addcat()}">
          <button class="btn sm ghost" data-act="addcat">${icon("plus")} Agregar</button></div>
        ${s.cat ? "" : `<p class="small muted mt">Elige una categoría o agrega una nueva.</p>`}
      </div>

      <div class="card">
        <div class="row between"><b>Tiempos</b><span class="chip primary">${mins(total(s))}</span></div>
        <p class="small muted" style="margin-top:4px">Trabajo y espera se alternan. En la espera el profesional queda libre y se hace otro servicio del cliente.</p>
        <div class="phases" style="margin:12px 0">${s.phases.map((m, i) => `<span class="${i % 2 ? "w" : "a"}" style="flex:${m || 1}"></span>`).join("")}</div>
        <div class="stack">${s.phases.map((m, i) => `
          <div class="row phase-row ${i % 2 ? "is-wait" : ""}">
            <span class="phase-tag">${i % 2 ? "Espera" : "Trabajo"}</span>
            <input class="input" inputmode="numeric" value="${m}" onchange="setPhase(${i}, this.value)">
            <span class="small muted">min</span>
            ${i % 2 ? `<button class="icon-btn" data-act="delphase" data-v="${i}" aria-label="Quitar espera">✕</button>` : '<span style="width:38px"></span>'}
          </div>`).join("")}</div>
        <button class="btn ghost sm mt" data-act="addphase">${icon("plus")} Agregar espera y trabajo</button>
      </div>

      <div class="card">
        <b>No compatible con</b>
        <p class="small muted" style="margin-top:4px">Servicios que no se pueden hacer al mismo tiempo (ej. tinte y corte). Si el cliente los elige juntos, se hacen uno después del otro.</p>
        <div class="chips mt">${others.map((o) => `<button class="pill ${incompatible(s, o) ? "on" : ""}" data-act="incompat" data-v="${o.id}">${o.name}</button>`).join("")}</div>
      </div>

      <div class="card">
        <b>Usa recursos limitados</b>
        <p class="small muted" style="margin-top:4px">Lo que ocupa el cliente durante el servicio. Nunca se reservan más a la vez de los que tiene el negocio.</p>
        ${resList().length ? `<div class="chips mt">${resList().map((r) => `<button class="pill ${(s.uses || []).includes(r.id) ? "on" : ""}" data-act="svcres" data-v="${r.id}">${r.name} (${r.qty})</button>`).join("")}</div>`
          : `<p class="small muted mt">Aún no hay recursos. Agrégalos en Perfil del negocio.</p>`}
      </div>
      <div class="card row"><div class="grow"><b>Recordar regreso</b><p class="small muted">Avisar al cliente tras X días</p></div><input class="input" style="width:70px" inputmode="numeric" value="${s.returnDays || ""}" ${inp("returnDays")}></div>
      <button class="btn" data-act="savesvc">Guardar servicio</button>
      ${isNew ? "" : `<button class="btn ghost" data-act="delsvc">Eliminar servicio</button>`}
    </div></div></div>`;
}
function setPhase(i, v) { state.draft.phases[i] = Math.max(i % 2 ? 1 : 5, Number(v) || 0); render(); }
function saveService() {
  const s = state.draft;
  if (!s.name.trim()) return toast("Ponle un nombre al servicio");
  if (!(s.cat || "").trim()) return toast("Elige una categoría");
  const clean = { ...s, name: s.name.trim(), cat: s.cat.trim(), price: Number(s.price) || 0,
    uses: (s.uses || []).filter(resById), returnDays: Number(s.returnDays) || undefined };
  delete clean.beds;
  const list = D().services.map((x) => ({ ...x }));
  const isNew = !svc(s.id);
  if (isNew) {
    clean.id = s.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36).slice(-4);
    const tmp = uploads[`${theme}:svc:_nuevo`];
    if (tmp) { delete uploads[`${theme}:svc:_nuevo`]; storeUpload(`svc:${clean.id}`, tmp); }
    list.push(clean);
  } else list[list.findIndex((x) => x.id === s.id)] = clean;
  // la incompatibilidad es de ida y vuelta: se limpia en los demás
  list.forEach((x) => { if (x.id !== clean.id) x.incompat = (x.incompat || []).filter((id) => id !== clean.id || (clean.incompat || []).includes(x.id)); });
  saveEdit("services", list);
  state.sheet = null; state.draft = null; state.newCats = []; state.goneCats = [];
  if (state.cat !== "Todos" && !categories().includes(state.cat)) state.cat = "Todos";
  render(); toast("Servicio guardado");
}

function aEquipo() {
  const d = D();
  return adminHeader("Equipo", `<button class="icon-btn" data-act="newemp" aria-label="Agregar empleado">${icon("plus")}</button>`) + `
    <div class="screen stack">
      <p class="small muted">Con el lápiz editas sus datos, horario y servicios. Al agregar a alguien le llegan por WhatsApp y correo su usuario, contraseña temporal y el enlace para ingresar.</p>
      ${d.team.map((m) => `
        <div class="card tap" data-act="editemp" data-v="${m.id}">
          <div class="row">${avatarHTML(m)}
            <div class="grow"><b>${m.name}</b><p class="small muted">${m.role}</p>
              <p class="small muted">${[m.phone && fmtPhone(m.phone), m.email].filter(Boolean).join(" · ") || "Sin datos de acceso"}</p></div>
            <button class="edit-fab sm" data-act="editemp" data-v="${m.id}" aria-label="Editar a ${m.name}">${icon("edit")}</button></div>
          ${m.bio ? `<p class="small muted clamp2" style="margin-top:10px">${m.bio}</p>` : ""}
          <div class="chips" style="margin-top:10px">${m.skills.map((id) => svc(id)).filter(Boolean).map((s) => `<span class="chip primary">${s.name}</span>`).join("")}</div>
        </div>`).join("")}
    </div>`;
}

/* Tarjeta de perfil que ve el cliente al tocar la foto */
function sheetProfile(id) {
  const m = member(id);
  const src = photo(`emp:${m.id}`, m.photo);
  return `<div class="sheet-bg" data-act="close"><div class="sheet profile-sheet">
    <div class="grab"></div>
    <div class="profile-photo" style="${src ? `background-image:url('${src}')` : `background:${m.color}`}">${src ? "" : `<span>${initials(m.name)}</span>`}</div>
    <h2 class="mt">${m.name}</h2>
    <p class="chip primary" style="margin-top:8px">${m.role}</p>
    ${m.bio ? `<p class="profile-bio">${m.bio}</p>` : ""}
    <p class="small muted mt"><b>Servicios que realiza</b></p>
    <div class="chips" style="margin-top:8px">${m.skills.map((x) => svc(x)).filter(Boolean).map((s) => `<span class="chip">${s.name}</span>`).join("")}</div>
    <button class="btn ghost mt" data-act="close">Cerrar</button>
  </div></div>`;
}

function sheetEmployee() {
  const m = state.draft, isNew = !member(m.id), self = !!state.selfEdit;
  const key = `emp:${m.id}`;
  const src = photo(key, m.photo);
  const inp = (field) => `oninput="state.draft.${field}=this.value"`;
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>${self ? "Editar mi perfil" : isNew ? "Nuevo empleado" : "Editar empleado"}</h2>
    <div class="stack mt">
      <label class="upload round" ${src ? `style="background-image:url('${src}')"` : ""}>
        <input type="file" accept="image/*" data-upload="${key}" hidden>
        <span class="upload-btn">${icon("camera")} ${src ? "Cambiar" : "Subir foto"}</span>
      </label>
      <label class="field"><span>Nombre</span><input class="input" value="${m.name}" placeholder="Ej. Juan Pérez" ${inp("name")}></label>
      ${self ? "" : `<label class="field"><span>Rol</span><input class="input" value="${m.role}" placeholder="Ej. Barbero" ${inp("role")}></label>
      <div class="card stack">
        <div><b>Acceso a la plataforma</b>
          <p class="small muted" style="margin-top:4px">Su correo o su teléfono es su usuario. ${isNew ? "Al guardar le enviamos" : "Le enviamos"} por WhatsApp y correo el usuario, una contraseña temporal y el enlace para ingresar. En su primer ingreso la cambia.</p></div>
        <label class="field"><span>Teléfono (WhatsApp)</span><input class="input" inputmode="tel" value="${m.phone || ""}" placeholder="Ej. 591 70000000" ${inp("phone")}></label>
        <label class="field"><span>Correo</span><input class="input" type="email" inputmode="email" value="${m.email || ""}" placeholder="nombre@correo.com" ${inp("email")}></label>
        ${isNew ? "" : `<a class="btn sm ghost" href="${accessLink(m)}" target="_blank" rel="noopener" onclick="toast('Acceso reenviado por WhatsApp y correo')">${WA_ICON.replace("<svg", '<svg style="width:16px;height:16px;vertical-align:-3px"')} Reenviar acceso</a>`}
      </div>`}
      <label class="field"><span>Descripción</span><textarea class="input" rows="3" placeholder="Lo que mejor sabe hacer, experiencia, estilo…" ${inp("bio")}>${m.bio || ""}</textarea></label>
      ${self ? "" : `<div><b>Horario semanal</b>
        <p class="small muted" style="margin-top:4px">Días y horas en que atiende cada semana, dentro del horario del negocio.</p></div>
      ${weekRows(m.schedule, false, "state.draft.schedule")}`}
      ${self ? "" : `<div class="card"><b>Servicios que sabe hacer</b>
        <div class="chips mt">${D().services.map((s) => `<button class="pill ${m.skills.includes(s.id) ? "on" : ""}" data-act="skill" data-v="${s.id}">${s.name}</button>`).join("")}</div></div>`}
      <button class="btn" data-act="saveemp">Guardar</button>
    </div></div></div>`;
}
function empDraft(m) {
  const d = JSON.parse(JSON.stringify(m));
  d.schedule = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, bizWeek(i) ? (d.schedule || {})[i] || null : null]));
  return d;
}
// Mensaje con los datos de ingreso (en el prototipo va al número de prueba)
const tempPass = (m) => `${bizSlug()}-${String(seed(m.id, m.email || "") % 9000 + 1000)}`;
function accessText(m) {
  return `Hola ${m.name.split(" ")[0]}, ya eres parte del equipo de ${D().business}. Ingresa aquí: ${location.origin}${location.pathname}#/login/empleado
Usuario: ${m.email || ""}${m.phone ? ` o tu teléfono ${fmtPhone(m.phone)}` : ""}
Contraseña temporal: ${tempPass(m)}
La primera vez que entres te pediremos cambiarla.`;
}
const accessLink = (m) => waLink(m.phone, accessText(m));
const normPhone = (p) => { const d = String(p || "").replace(/\D/g, ""); return d.length === 8 ? "591" + d : d; };

function saveEmployee() {
  const m = state.draft;
  if (!m.name.trim()) return toast("Ponle un nombre");
  if (!state.selfEdit) {
    m.email = (m.email || "").trim().toLowerCase(); m.phone = normPhone(m.phone);
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(m.email)) return toast("Pon un correo válido: es su usuario");
    if (m.phone.length < 11) return toast("Pon su teléfono con WhatsApp (8 dígitos)");
    const dup = D().team.find((t) => t.id !== m.id && (t.email === m.email || t.phone === m.phone));
    if (dup) return toast(`Ese ${dup.email === m.email ? "correo" : "teléfono"} ya lo usa ${dup.name.split(" ")[0]}`);
  }
  const sc = m.schedule;
  if (Object.values(sc).some((h) => h && h[0] >= h[1])) return toast("La hora de salida debe ser después de la de entrada");
  const bad = Object.entries(sc).find(([wd, h]) => outsideBiz(+wd, h));
  if (bad) { const b = bizWeek(+bad[0]); return toast(`${DAY_NAMES[bad[0]]}: el negocio atiende ${b ? `de ${b[0]} a ${b[1]}` : "cerrado"}`); }
  const list = D().team.map((x) => ({ ...x }));
  const i = list.findIndex((x) => x.id === m.id);
  if (i >= 0) list[i] = { ...m }; else list.push({ ...m });
  saveEdit("team", list);
  const self = state.selfEdit;
  state.sheet = null; state.draft = null; state.selfEdit = false;
  render(); toast(self ? "Perfil actualizado" : i < 0 ? `Acceso enviado a ${m.name.split(" ")[0]} por WhatsApp y correo` : "Empleado guardado");
}

/* ---------- Finanzas por mes ----------
   finance[AAAA-MM] = { variable: [{label, amount}], salaries: { idEmpleado: monto } }
   Si un mes no tiene datos: variables de ejemplo (meses pasados y el actual)
   y sueldos del mes anterior guardado o el sueldo base. */
function finMonth(offset) {
  const d = D(), now = new Date(), base = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const key = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}`, fin = d.finance || {}, rec = fin[key] || {};
  const prevSal = Object.keys(fin).filter((k) => k < key && fin[k].salaries).sort().pop();
  const baseSal = { ...(d.salaries || {}), ...(prevSal ? fin[prevSal].salaries : {}) };
  const salaries = Object.fromEntries(d.team.map((m) => [m.id, Number((rec.salaries || baseSal)[m.id]) || 0]));
  const variable = rec.variable || (offset <= 0 ? (d.variableSample || []) : []);
  const all = [];
  for (let dt = new Date(base); dt.getMonth() === base.getMonth(); dt.setDate(dt.getDate() + 1)) d.team.forEach((m) => all.push(...apptsFor(m.id, dt)));
  const paid = all.filter((a) => a.attend !== "no");
  const bySvc = d.services.map((s) => { const l = paid.filter((a) => a.s.id === s.id); return { s, n: l.length, bs: l.length * s.price }; }).filter((x) => x.n).sort((a, b) => b.bs - a.bs);
  return { key, label: `${MONTHS[base.getMonth()]} ${base.getFullYear()}`, variable, salaries, income: paid.reduce((a, x) => a + x.s.price, 0), count: paid.length, noShow: all.length - paid.length, bySvc };
}
function saveFin(key, patch) { const fin = { ...(D().finance || {}) }; fin[key] = { ...(fin[key] || {}), ...patch }; saveEdit("finance", fin); }
// Lista editable (gastos fijos o variables)
function sheetMoneyList() {
  const x = state.money;
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>${x.title}</h2><p class="small muted" style="margin-top:4px">${x.sub}</p>
    <div class="stack mt">${x.rows.map((r, i) => `
      <div class="card row res-row">
        <input class="input grow" value="${r.label}" placeholder="Concepto" oninput="state.money.rows[${i}].label=this.value">
        <input class="input money-in" inputmode="decimal" value="${r.amount}" placeholder="Bs" oninput="state.money.rows[${i}].amount=this.value" aria-label="Monto">
        <button class="icon-btn" data-act="moneydel" data-v="${i}" aria-label="Quitar">✕</button>
      </div>`).join("")}
      <button class="btn ghost sm" data-act="moneyadd">${icon("plus")} Agregar gasto</button>
      <button class="btn" data-act="moneysave">Guardar</button>
    </div></div></div>`;
}
function sheetSalaries() {
  const x = state.money;
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>Sueldos · ${x.label}</h2><p class="small muted" style="margin-top:4px">Lo que se paga a cada uno este mes. El mes siguiente parte de estos montos.</p>
    <div class="stack mt">${D().team.map((m) => `
      <div class="card row res-row">${avatarHTML(m, "sm")}<b class="grow">${m.name}</b>
        <input class="input money-in" inputmode="decimal" value="${x.sal[m.id] || 0}" oninput="state.money.sal['${m.id}']=this.value" aria-label="Sueldo de ${m.name}">
      </div>`).join("")}
      <button class="btn" data-act="salsave">Guardar</button>
    </div></div></div>`;
}
// Reporte descargable (CSV para Excel)
function finDownload() {
  const d = D(), f = finMonth(state.finMonth);
  const fixed = d.expenses.reduce((a, e) => a + e.amount, 0), vari = f.variable.reduce((a, e) => a + e.amount, 0);
  const sal = Object.values(f.salaries).reduce((a, n) => a + n, 0);
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`, rows = [];
  rows.push([`${d.business} · Ingresos y egresos`, f.label], []);
  rows.push(["INGRESOS", "Cantidad", "Monto (Bs)"]);
  f.bySvc.forEach((x) => rows.push([x.s.name, x.n, x.bs]));
  rows.push(["Total ingresos", f.count, f.income], []);
  rows.push(["EGRESOS", "Tipo", "Monto (Bs)"]);
  d.expenses.forEach((e) => rows.push([e.label, "Fijo", e.amount]));
  f.variable.forEach((e) => rows.push([e.label, "Variable", e.amount]));
  d.team.forEach((m) => rows.push([`Sueldo ${m.name}`, "Sueldo", f.salaries[m.id] || 0]));
  rows.push(["Total egresos", "", fixed + vari + sal], []);
  rows.push(["GANANCIA NETA", "", f.income - fixed - vari - sal]);
  const csv = "\ufeff" + rows.map((r) => r.map(q).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `ingresos-egresos-${bizSlug()}-${f.key}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Reporte descargado");
}

// Rango de fechas de los reportes (por defecto: este mes)
function repRange() {
  const now = new Date(), y = now.getFullYear(), mo = now.getMonth(), k = (a, b, c) => dayKey(new Date(a, b, c));
  const p = state.rep.preset;
  if (p === "pasado") return { from: k(y, mo - 1, 1), to: k(y, mo, 0) };
  if (p === "3m") return { from: k(y, mo - 2, 1), to: k(y, mo + 1, 0) };
  if (p === "anio") return { from: k(y, 0, 1), to: k(y, 11, 31) };
  if (p === "rango") { const f = state.rep.from || k(y, mo, 1), t = state.rep.to || k(y, mo + 1, 0); return f <= t ? { from: f, to: t } : { from: t, to: f }; }
  return { from: k(y, mo, 1), to: k(y, mo + 1, 0) };
}

function aMas() {
  const d = D(); const t = state.masTab;
  const tabs = `<div class="tabs-scroll">${[["reportes", "Reportes"], ["finanzas", "Finanzas"], ["plan", "Suscripción"]].map(([k, l]) => `<button class="pill ${t === k ? "on" : ""}" data-act="mas" data-v="${k}">${l}</button>`).join("")}</div>`;
  let body = "";
  if (t === "reportes") {
    const r = repRange(), all = [];
    for (let dt = fromKey(r.from); dayKey(dt) <= r.to; dt.setDate(dt.getDate() + 1)) d.team.forEach((m) => all.push(...apptsFor(m.id, dt)));
    const svcCounts = d.services.map((s) => ({ s, n: all.filter((a) => a.s.id === s.id).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
    const teamCounts = d.team.map((m) => ({ m, n: all.filter((a) => a.member.id === m.id).length, bs: all.filter((a) => a.member.id === m.id).reduce((t, a) => t + a.s.price, 0) })).sort((a, b) => b.n - a.n);
    const max = svcCounts.length ? svcCounts[0].n : 1, tmax = Math.max(1, ...teamCounts.map((x) => x.n));
    const presets = [["mes", "Este mes"], ["pasado", "Mes pasado"], ["3m", "Últimos 3 meses"], ["anio", "Este año"], ["rango", "Elegir fechas"]];
    const nice = (k) => { const x = fromKey(k); return `${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3)} ${x.getFullYear()}`; };
    body = `
      <div class="card mt">
        <div class="chips">${presets.map(([k, l]) => `<button class="pill ${state.rep.preset === k ? "on" : ""}" data-act="reppreset" data-v="${k}">${l}</button>`).join("")}</div>
        ${state.rep.preset === "rango" ? `<div class="row mt" style="gap:8px">
          <label class="field grow"><span>Desde</span><input class="input" type="date" value="${r.from}" max="${r.to}" onchange="state.rep.from=this.value; render()"></label>
          <label class="field grow"><span>Hasta</span><input class="input" type="date" value="${r.to}" min="${r.from}" onchange="state.rep.to=this.value; render()"></label></div>` : ""}
        <p class="small muted mt">${nice(r.from)} – ${nice(r.to)}</p>
      </div>
      <div class="kpis mt">
        <div class="card kpi hl"><span class="small muted">Reservas</span><div class="val">${all.length}</div></div>
        <div class="card kpi"><span class="small muted">Ingresos</span><div class="val">${money(all.filter((a) => a.attend !== "no").reduce((t, a) => t + a.s.price, 0))}</div></div>
      </div>
      ${all.some((a) => a.attend) ? `<p class="small muted mt">${all.filter((a) => a.attend === "si").length} asistieron · ${all.filter((a) => a.attend === "no").length} no asistieron (no cuentan en ingresos)</p>` : ""}
      <div class="card mt"><b>Servicios más solicitados</b>
        ${svcCounts.length ? svcCounts.slice(0, 8).map(({ s, n }) => `<div class="bar-row"><span>${s.name}</span><div class="bar"><i style="width:${(n / max) * 100}%"></i></div><b>${n}</b></div>`).join("")
          : `<p class="small muted mt">Sin reservas en estas fechas</p>`}</div>
      <div class="card mt"><b>Profesional más solicitado</b>
        ${teamCounts.map(({ m, n }) => `<div class="bar-row"><span>${m.name.split(" ")[0]}</span><div class="bar acc"><i style="width:${(n / tmax) * 100}%"></i></div><b>${n}</b></div>`).join("")}</div>`;
  } else if (t === "finanzas") {
    const f = finMonth(state.finMonth), mk = f.key;
    const fixed = d.expenses.reduce((a, e) => a + e.amount, 0), vari = f.variable.reduce((a, e) => a + e.amount, 0);
    const sal = Object.values(f.salaries).reduce((a, n) => a + n, 0), egresos = fixed + vari + sal;
    const list = (rows) => rows.length ? rows.map((e) => `<div class="ticket"><div class="line"><span>${e.label}</span><span>${money(e.amount)}</span></div></div>`).join("") : `<p class="small muted mt">Sin registros</p>`;
    const head = (title, sub, act, total) => `<div class="row between"><div><b>${title}</b><p class="small muted">${sub}</p></div>
      <div class="row" style="gap:10px"><b>${money(total)}</b><button class="edit-fab sm" data-act="${act}" aria-label="Editar ${title}">${icon("edit")}</button></div></div>`;
    body = `
      <div class="row between mt">
        <button class="icon-btn" data-act="finmonth" data-v="-1" aria-label="Mes anterior">${icon("back")}</button>
        <div class="center"><h2 style="text-transform:capitalize">${f.label}</h2><span class="small muted">Ingresos y egresos</span></div>
        <button class="icon-btn" data-act="finmonth" data-v="1" aria-label="Mes siguiente" style="transform:scaleX(-1)">${icon("back")}</button>
      </div>
      <div class="kpis mt">
        <div class="card kpi"><span class="small muted">Ingresos</span><div class="val">${money(f.income)}</div></div>
        <div class="card kpi"><span class="small muted">Egresos</span><div class="val">${money(egresos)}</div></div>
      </div>
      <div class="card kpi hl mt"><span class="small muted">Ganancia neta</span><div class="val">${money(f.income - egresos)}</div></div>
      <div class="card mt"><b>Ingresos por servicio</b><p class="small muted">${f.count} reservas atendidas${f.noShow ? ` · ${f.noShow} no asistieron` : ""}</p>
        ${f.bySvc.length ? f.bySvc.map((x) => `<div class="ticket"><div class="line"><span>${x.s.name} <span class="muted">× ${x.n}</span></span><span>${money(x.bs)}</span></div></div>`).join("") : `<p class="small muted mt">Sin reservas</p>`}</div>
      <div class="card mt">${head("Gastos fijos", "Se repiten todos los meses", "editfixed", fixed)}${list(d.expenses)}</div>
      <div class="card mt">${head("Gastos variables", "Solo de este mes", "editvar", vari)}${list(f.variable)}</div>
      <div class="card mt">${head("Sueldos", "De este mes", "editsal", sal)}
        ${d.team.map((m) => `<div class="ticket"><div class="line"><span class="row" style="gap:8px">${avatarHTML(m, "xs")}${m.name}</span><span>${money(f.salaries[m.id] || 0)}</span></div></div>`).join("")}</div>
      <button class="btn mt" data-act="findownload">${icon("download")} Descargar reporte del mes</button>
      <p class="small muted center" style="margin-top:6px">Archivo para Excel con ingresos y egresos de ${f.label}</p>`;
  } else {
    body = `
      <div class="card mt"><div class="row between"><b>Plan Profesional</b><span class="chip accent">● Activo</span></div>
        <div class="val head" style="font-size:2rem;margin:10px 0">Bs 150<span class="small muted"> / mes</span></div>
        <p class="small muted">Próximo cobro: 1 de ${MONTHS[(new Date().getMonth() + 1) % 12]}</p></div>
      <div class="card mt" style="border-color:var(--warn)"><b>Si el pago no se registra</b><p class="small muted" style="margin-top:6px">El enlace de reservas y el panel quedan en pausa hasta regularizar el pago. Tus datos se conservan.</p></div>
      <div class="card mt"><b>Historial de pagos</b>
        ${[0, 1, 2].map((i) => { const dt = new Date(); dt.setMonth(dt.getMonth() - i); return `<div class="ticket"><div class="line"><span>1 de ${MONTHS[dt.getMonth()]}</span><span class="chip accent">Pagado</span></div></div>`; }).join("")}</div>
      <button class="btn mt" onclick="toast('Pago con QR (próximamente)')">Pagar con QR</button>`;
  }
  return adminHeader("Más") + `<div class="screen">${tabs}${body}</div>`;
}

function resCard() {
  const list = resList();
  return `<div class="card mt">
    <div class="row between"><b>Recursos limitados</b>
      <button class="edit-fab sm" data-act="editres" aria-label="Editar recursos">${icon("edit")}</button></div>
    <p class="small muted" style="margin-top:4px">Sillas, camillas y lo que tengas en cantidad fija. En cada servicio eliges cuáles usa.</p>
    ${list.length ? `<div class="week-list">${list.map((r) => `<div class="row between"><span>${r.name}</span><b>${r.qty}</b></div>`).join("")}</div>`
      : `<p class="small muted mt">Sin recursos limitados</p>`}
  </div>`;
}
function sheetResources() {
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>Recursos limitados</h2>
    <p class="small muted" style="margin-top:4px">Cuántos tienes de cada uno. Ej. Sillas 6, Camillas 2.</p>
    <div class="stack mt">${state.res.map((r, i) => `
      <div class="card row res-row">
        <input class="input grow" value="${r.name}" placeholder="Ej. Camillas" oninput="state.res[${i}].name=this.value">
        <input class="input res-qty" inputmode="numeric" value="${r.qty}" oninput="state.res[${i}].qty=this.value" aria-label="Cantidad">
        <button class="icon-btn" data-act="delres" data-v="${i}" aria-label="Quitar">✕</button>
      </div>`).join("")}
      <button class="btn ghost sm" data-act="addres">${icon("plus")} Agregar recurso</button>
      <button class="btn" data-act="saveres">Guardar</button>
    </div></div></div>`;
}

/* ---------- Ubicación del negocio (mapa) ---------- */
const mapsUrl = (d) => `https://www.google.com/maps/search/?api=1&query=${d.lat != null ? `${d.lat},${d.lng}` : encodeURIComponent(d.address)}`;
const mapEmbed = (d) => { const a = 0.004, b = 0.0025;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${d.lng - a},${d.lat - b},${d.lng + a},${d.lat + b}&layer=mapnik&marker=${d.lat},${d.lng}`; };
// Leaflet (mapa para elegir el punto) se carga solo cuando se abre el editor
function loadLeaflet() {
  if (!loadLeaflet.p) loadLeaflet.p = new Promise((ok, fail) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    const js = document.createElement("script"); js.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    js.onload = () => ok(window.L); js.onerror = () => { loadLeaflet.p = null; fail(); };
    document.head.append(css, js);
  });
  return loadLeaflet.p;
}
function mapStatus(t) { const el = document.getElementById("mapStatus"); if (el) el.textContent = t; }
async function reverseAddr(lat, lng) {
  mapStatus("Buscando la dirección…");
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&accept-language=es`);
    const a = (await r.json()).address || {};
    const street = a.road ? `${a.road}${a.house_number ? ` #${a.house_number}` : ""}` : a.pedestrian || a.neighbourhood || "";
    const txt = [street, a.suburb || a.neighbourhood, a.city || a.town || a.village || a.county].filter((x, i, l) => x && l.indexOf(x) === i).join(", ");
    if (txt && state.bizDraft) { state.bizDraft.address = txt; const el = document.getElementById("bizAddr"); if (el) el.value = txt; }
    mapStatus(txt ? "Revisa la dirección: puedes corregir el número a mano." : "Ubicación marcada. Escribe la dirección a mano.");
  } catch { mapStatus("Ubicación marcada. Escribe la dirección a mano."); }
}
function mapBind() {
  const el = document.getElementById("mapPick");
  if (!el || el.dataset.ready) return;
  el.dataset.ready = "1";
  loadLeaflet().then((LF) => {
    if (!document.body.contains(el)) return;
    const d = state.bizDraft;
    const map = LF.map(el, { zoomControl: true }).setView([d.lat, d.lng], 16);
    LF.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    const pin = LF.divIcon({ className: "", html: `<div class="map-pin">${icon("pin")}</div>`, iconSize: [36, 36], iconAnchor: [18, 34] });
    const mk = LF.marker([d.lat, d.lng], { draggable: true, icon: pin }).addTo(map);
    const set = (ll, rev = true) => { d.lat = +ll.lat.toFixed(6); d.lng = +ll.lng.toFixed(6); mk.setLatLng(ll); if (rev) reverseAddr(d.lat, d.lng); };
    map.on("click", (e) => set(e.latlng));
    mk.on("dragend", () => set(mk.getLatLng()));
    mapBind.api = { map, set };
    setTimeout(() => map.invalidateSize(), 300);
  }).catch(() => { el.innerHTML = `<div class="map-off small muted">No se pudo cargar el mapa. Escribe la dirección a mano.</div>`; });
}
async function mapSearch() {
  const q = (document.getElementById("mapQ") || {}).value || "";
  if (!q.trim()) return toast("Escribe una dirección o lugar");
  mapStatus("Buscando…");
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=bo&accept-language=es&q=${encodeURIComponent(q)}`);
    const [hit] = await r.json();
    if (!hit) return mapStatus("No encontramos ese lugar. Prueba con otra dirección o toca el mapa.");
    const ll = { lat: +hit.lat, lng: +hit.lon };
    if (mapBind.api) { mapBind.api.map.setView(ll, 17); mapBind.api.set(ll); }
  } catch { mapStatus("No se pudo buscar. Toca el mapa para marcar la ubicación."); }
}

function sheetBizInfo() {
  const d = state.bizDraft, inp = (f) => `oninput="state.bizDraft.${f}=this.value"`;
  return `<div class="sheet-bg" data-act="close"><div class="sheet">
    <div class="grab"></div><h2>Datos del negocio</h2>
    <div class="stack mt">
      <label class="field"><span>Nombre del negocio</span><input class="input" value="${d.business}" ${inp("business")}></label>
      <label class="field"><span>Frase corta</span><input class="input" value="${d.tagline}" placeholder="Ej. Cortes clásicos, fades y barba" ${inp("tagline")}></label>
      <label class="field"><span>Descripción</span><textarea class="input" rows="4" placeholder="Qué ofreces, desde cuándo, qué te hace distinto…" ${inp("about")}>${d.about}</textarea></label>
      <label class="field"><span>WhatsApp del negocio</span><input class="input" inputmode="tel" value="${d.phone}" placeholder="Ej. 591 70000000" ${inp("phone")}></label>
      <div class="field"><span>Ubicación</span>
        <div class="row" style="gap:8px"><input class="input grow" id="mapQ" placeholder="Busca una calle o lugar" onkeydown="if(event.key==='Enter')mapSearch()">
          <button class="btn sm ghost" onclick="mapSearch()">Buscar</button></div>
        <div id="mapPick" class="map-pick mt"></div>
        <p class="small muted" id="mapStatus" style="margin-top:6px">Toca el mapa o arrastra el pin hasta tu local.</p>
      </div>
      <label class="field"><span>Dirección</span><input class="input" id="bizAddr" value="${d.address}" ${inp("address")}></label>
      <button class="btn" data-act="savebiz">Guardar</button>
    </div></div></div>`;
}

function aPerfil() {
  const d = D(), cover = photo("cover", d.cover), logo = photo("logo", d.logo);
  return adminHeader("Perfil del negocio") + `<div class="screen">
      <div class="biz-media">
        <label class="upload cover-up biz-cover" ${cover ? `style="background-image:url('${cover}')"` : ""}>
          <input type="file" accept="image/*" data-upload="cover" hidden>
          <span class="upload-btn">${icon("camera")} Portada</span>
        </label>
        <label class="upload logo-up" ${logo ? `style="background-image:url('${logo}')"` : ""}>
          <input type="file" accept="image/*" data-upload="logo" hidden>
          ${logo ? "" : `<b class="logo-mark">${d.mark}</b>`}
          <span class="upload-btn">${icon("camera")} Logo</span>
        </label>
      </div>
      <p class="small muted center" style="margin-top:8px">Toca la portada o el logo para cambiarlos</p>

      <div class="card mt profile-card biz-card">
        <button class="edit-fab" data-act="editbiz" aria-label="Editar datos del negocio">${icon("edit")}</button>
        <h2 class="biz-name" style="padding-right:48px">${d.business}</h2>
        <p class="biz-tag">${d.tagline}</p>
        <p class="biz-about" style="margin-bottom:6px">${d.about}</p>
        <div class="info-list" style="padding:0">
          <a class="info-row" href="${mapsUrl(d)}" target="_blank" rel="noopener"><span class="info-ico">${icon("pin")}</span>
            <div class="grow"><b>Ubicación</b><p class="small muted">${d.address}</p></div></a>
          ${d.lat != null ? `<iframe class="map-mini" src="${mapEmbed(d)}" loading="lazy" title="Mapa"></iframe>` : ""}
          <div class="info-row"><span class="info-ico">${icon("phone")}</span>
            <div class="grow"><b>WhatsApp</b><p class="small muted">${fmtPhone(d.phone)}</p></div></div>
        </div>
      </div>
      <div class="stack">
        ${weekCard(null)}
        ${resCard()}
        <a class="card row" href="#/cliente"><div class="grow"><b>Ver como cliente</b><p class="small muted">Así se ve tu portada</p></div><span class="muted">›</span></a>
        <div class="card row"><div class="grow"><b>Enlace para clientes</b><p class="small muted">reservas.app/${bizSlug()}</p></div><button class="btn sm" data-act="copylink" data-v="public">Copiar</button></div>
        <a class="btn ghost" href="#/">Cerrar sesión</a>
        <button class="btn ghost small" data-act="resetdemo">Restablecer datos de ejemplo</button>
      </div></div>`;
}

/* ---------- Acciones (clics delegados) ---------- */
const actions = {
  cat: (v) => { state.cat = v; render(); },
  toggle: (v) => { state.cart = state.cart.includes(v) ? state.cart.filter((x) => x !== v) : [...state.cart, v]; state.slot = null; render(); },
  main: (v) => { state.who.main = v; state.slot = null; render(); },
  extra: (v) => {  // el ayudante toma lo que falta y sabe hacer; si ya no falta nada, reemplaza al otro ayudante
    const m = member(v), { missing, main } = teamPlan();
    const pool = missing.some((id) => m.skills.includes(id)) ? missing : state.cart.filter((id) => !main.skills.includes(id));
    pool.filter((id) => m.skills.includes(id)).forEach((id) => (state.who.extra[id] = v));
    state.slot = null; render();
  },
  helper: (v) => { const a = teamPlan().assign; state.cart.some((id) => a[id] === v) ? actions.unextra(v) : actions.extra(v); },
  unextra: (v) => { Object.keys(state.who.extra).forEach((id) => state.who.extra[id] === v && delete state.who.extra[id]); state.slot = null; render(); },
  profile: (v) => { state.prevSheet = state.sheet; state.sheet = () => sheetProfile(v); render(); },  // al cerrar vuelve a la ficha anterior
  svcinfo: (v) => { state.sheet = () => sheetServiceInfo(v); render(); },
  svcinfotoggle: (v) => slideDown(() => { state.cart = state.cart.includes(v) ? state.cart.filter((x) => x !== v) : [...state.cart, v]; state.slot = null; state.sheet = null; render(); }),
  day: (v) => { state.day = Number(v); state.slot = null; render(); },
  slot: (v) => { state.slot = v; render(); },
  reset: () => { Object.assign(state, { cart: [], assign: {}, day: 0, slot: null, name: "", phone: "", who: { main: null, extra: {} }, plan: null }); go("#/cliente"); },
  calday: (v) => { state.calDay = v; render(); },
  appt: (v) => { state.apptRef = v; state.apptDel = false; state.sheet = sheetAppt; render(); },
  attend: (v) => {
    const att = { ...(D().apptAttend || {}) }, k = state.apptRef;
    if (att[k] === v) delete att[k]; else att[k] = v; // tocar de nuevo lo desmarca
    saveEdit("apptAttend", att); render();
    toast(att[k] ? (v === "si" ? "Marcada: asistió" : "Marcada: no asistió") : "Asistencia sin marcar");
  },
  apptdel: (v) => { state.apptDel = v !== "no"; render(); },
  apptdelok: () => {
    const key = state.apptRef;
    if (key.startsWith("g|")) saveEdit("apptRemoved", [...(D().apptRemoved || []), key]);
    else saveEdit("apptExtra", (D().apptExtra || []).filter((e) => `x|${e.id}` !== key));
    slideDown(() => { state.sheet = null; state.apptRef = null; state.apptDel = false; render(); toast("Cita eliminada"); });
  },
  apptedit: () => {
    const a = findAppt(state.apptRef);
    state.apptDraft = { key: a.key, client: a.client, phone: a.phone, sid: a.s.id, member: a.member.id, date: a.date, time: a.time, lock: state.route === "empleado" };
    state.prevSheet = sheetAppt; state.sheet = sheetApptEdit; render();
  },
  apptnew: () => {
    const emp = state.route === "empleado"; // el empleado solo agenda para sí mismo
    const m = (emp ? member(state.empId) : member(state.agWho)) || D().team[0];
    const today = dayKey(new Date()), onToday = location.hash.endsWith("/hoy");
    const dk = !onToday && state.calDay && state.calDay >= today ? state.calDay : today;
    const sid = m.skills.find(svc) || D().services[0].id;
    state.apptDraft = { key: null, client: "", phone: "", sid, member: m.id, date: dk, time: "", lock: emp };
    state.prevSheet = null; state.sheet = sheetApptEdit; render();
  },
  apptpro: (v) => { state.apptDraft.member = v; render(); },
  appttime: (v) => { state.apptDraft.time = v; render(); },
  apptsave: () => {
    const x = state.apptDraft, m = member(x.member), s = svc(x.sid), first = m.name.split(" ")[0];
    if (!x.client.trim()) return toast("Pon el nombre del cliente");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return toast("Elige una fecha");
    if (!apptTimes(x).some((t) => t.ok && t.time === x.time)) return toast("Elige una hora disponible");
    const date = fromKey(x.date);
    const rec = { member: m.id, date: x.date, time: x.time, sid: x.sid, client: x.client.trim(), phone: x.phone.replace(/\D/g, "") };
    let key = x.key;
    if (!key) { const id = Date.now().toString(36); key = `x|${id}`; saveEdit("apptExtra", [...(D().apptExtra || []), { id, ...rec }]); }
    else if (key.startsWith("g|")) {
      const id = Date.now().toString(36); key = `x|${id}`;
      saveEdit("apptRemoved", [...(D().apptRemoved || []), x.key]);
      saveEdit("apptExtra", [...(D().apptExtra || []), { id, ...rec }]);
      const att = { ...(D().apptAttend || {}) }; if (att[x.key]) { att[key] = att[x.key]; delete att[x.key]; saveEdit("apptAttend", att); }
    } else saveEdit("apptExtra", (D().apptExtra || []).map((e) => (`x|${e.id}` === key ? { ...e, ...rec } : e)));
    const nw = new Date(); state.calDay = x.date; state.calMonth = (date.getFullYear() - nw.getFullYear()) * 12 + date.getMonth() - nw.getMonth();
    state.apptRef = key; state.apptDraft = null; state.prevSheet = null; state.sheet = sheetAppt; render();
    toast(x.key ? `Cita guardada · avísale a ${rec.client.split(" ")[0]}` : "Cita agendada");
  },
  calmonth: (v) => { state.calMonth += Number(v); state.calDay = null; render(); },
  agwho: (v) => { state.agWho = v; render(); window.scrollTo(0, 0); },
  editweek: (v) => {
    const m = v === "_biz" ? { id: "_biz", name: D().business, schedule: D().hours || {} } : member(v);
    const draft = JSON.parse(JSON.stringify(m));
    draft.schedule = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, (draft.schedule || {})[i] || null]));
    if (v !== "_biz") Object.keys(draft.schedule).forEach((i) => { if (!bizWeek(+i)) draft.schedule[i] = null; });
    state.week = draft; state.prevSheet = state.sheet; state.sheet = sheetWeek; render();
  },
  weekday: (v) => {
    const t = state.sheet === sheetWeek ? state.week : state.draft, sc = t.schedule;
    sc[v] = sc[v] ? null : [...(t.id === "_biz" ? ["09:00", "20:00"] : bizWeek(+v))]; render();
  },
  saveweek: () => {
    const d = state.week, sc = d.schedule;
    if (Object.values(sc).some((h) => h && h[0] >= h[1])) return toast("La hora de salida debe ser después de la de entrada");
    if (d.id === "_biz") {
      saveEdit("hours", sc);
      // quien quede fuera del nuevo horario se ajusta al horario del negocio
      const fixed = D().team.filter((m) => Object.entries(m.schedule || {}).some(([wd, h]) => outsideBiz(+wd, h)));
      if (fixed.length) saveEdit("team", D().team.map((m) => ({ ...m, schedule: Object.fromEntries(Object.entries(m.schedule || {}).map(([wd, h]) => {
        const b = sc[wd]; if (!h || !b) return [wd, null];
        const r = [h[0] > b[0] ? h[0] : b[0], h[1] < b[1] ? h[1] : b[1]]; return [wd, r[0] < r[1] ? r : null]; })) })));
      finishWeek(); toast(fixed.length ? `Horario guardado · se ajustó el horario de ${fixed.map((m) => m.name.split(" ")[0]).join(", ")}` : "Horario de atención guardado");
      return;
    }
    const bad = Object.entries(sc).find(([wd, h]) => outsideBiz(+wd, h));
    if (bad) { const b = bizWeek(+bad[0]); return toast(`${DAY_NAMES[bad[0]]}: el negocio atiende ${b ? `de ${b[0]} a ${b[1]}` : "cerrado"}`); }
    updateMember(d.id, (m) => ({ ...m, schedule: sc }));
    if (state.draft && state.draft.id === d.id) state.draft.schedule = sc; // el perfil abierto ve el horario nuevo
    finishWeek(); toast("Horario guardado");
  },
  dayedit: (v) => {
    const who = state.route === "admin" ? state.agWho : state.empId, m = member(who), date = fromKey(v);
    const sp = specialOn(m, date), h = (sp && sp.hours) || (m.schedule || {})[date.getDay()] || ["09:00", "18:00"];
    state.special = { date: v, who, mode: sp && !sp.hours ? "off" : "hours", from: h[0], to: h[1] };
    state.sheet = sheetDay; render();
  },
  daymode: (v) => { state.special.mode = v; render(); },
  savedaysp: () => {
    const x = state.special;
    if (x.mode === "hours" && x.from >= x.to) return toast("La hora de salida debe ser después de la de entrada");
    const bz = bizDay(fromKey(x.date));
    if (x.mode === "hours" && outsideBizDay(fromKey(x.date), [x.from, x.to])) return toast(bz ? `El negocio atiende de ${bz[0]} a ${bz[1]} ese día` : "El negocio no abre ese día");
    const normal = (member(x.who).schedule || {})[fromKey(x.date).getDay()];
    const same = x.mode === "hours" && normal && normal[0] === x.from && normal[1] === x.to;
    updateMember(x.who, (m) => ({ ...m, daysOff: [...(m.daysOff || []).filter((o) => o.date !== x.date),
      ...(same ? [] : [x.mode === "off" ? { date: x.date } : { date: x.date, hours: [x.from, x.to] }])] }));
    slideDown(() => { state.sheet = null; state.special = null; render(); toast(same ? "Queda con su horario normal" : x.mode === "off" ? "No trabajará ese día" : "Horario del día guardado"); });
  },
  cleardaysp: () => {
    const x = state.special;
    updateMember(x.who, (m) => ({ ...m, daysOff: (m.daysOff || []).filter((o) => o.date !== x.date) }));
    slideDown(() => { state.sheet = null; state.special = null; render(); toast("Vuelve a su horario normal"); });
  },
  bizday: (v) => {
    const date = fromKey(v), c = bizSpecialOn(date), h = (c && c.hours) || bizWeek(date.getDay()) || ["09:00", "14:00"];
    state.closing = { date: v, mode: c && !c.hours ? "off" : "hours", from: h[0], to: h[1] };
    state.sheet = sheetBizDay; render();
  },
  bizdaymode: (v) => { state.closing.mode = v; render(); },
  savebizday: () => {
    const x = state.closing, normal = bizWeek(fromKey(x.date).getDay());
    if (x.mode === "hours" && x.from >= x.to) return toast("La hora de cierre debe ser después de la de apertura");
    const same = x.mode === "hours" ? normal && normal[0] === x.from && normal[1] === x.to : !normal;
    saveEdit("closures", [...(D().closures || []).filter((c) => c.date !== x.date),
      ...(same ? [] : [x.mode === "off" ? { date: x.date } : { date: x.date, hours: [x.from, x.to] }])]);
    slideDown(() => { state.sheet = null; state.closing = null; render(); toast(same ? "Queda con su horario normal" : x.mode === "off" ? "Negocio cerrado ese día" : "Horario del negocio guardado para ese día"); });
  },
  clearbizday: () => {
    const x = state.closing;
    saveEdit("closures", (D().closures || []).filter((c) => c.date !== x.date));
    slideDown(() => { state.sheet = null; state.closing = null; render(); toast("Vuelve al horario normal"); });
  },
  emp: (v) => { state.empId = v; render(); },
  notifs: () => { state.notifSeen = true; state.sheet = sheetNotifs; render(); },
  loginpick: (v) => { state.loginEmp = v; render(); },
  loginemp: () => {
    const m = findByLogin(document.getElementById("empUser").value);
    if (!m) return toast("Usuario no encontrado");
    state.empId = m.id; state.loginEmp = null; go("#/empleado/mes");
  },
  mas: (v) => { state.masTab = v; render(); },
  finmonth: (v) => { state.finMonth += Number(v); render(); },
  findownload: () => finDownload(),
  editfixed: () => { state.money = { kind: "fixed", title: "Gastos fijos", sub: "Se repiten todos los meses: alquiler, servicios…", rows: D().expenses.map((e) => ({ ...e })) }; state.sheet = sheetMoneyList; render(); },
  editvar: () => { const f = finMonth(state.finMonth); state.money = { kind: "var", key: f.key, title: `Gastos variables · ${f.label}`, sub: "Lo que gastaste solo este mes: insumos, reparaciones…", rows: f.variable.map((e) => ({ ...e })) }; state.sheet = sheetMoneyList; render(); },
  editsal: () => { const f = finMonth(state.finMonth); state.money = { key: f.key, label: f.label, sal: { ...f.salaries } }; state.sheet = sheetSalaries; render(); },
  moneyadd: () => { state.money.rows.push({ label: "", amount: "" }); render(); },
  moneydel: (v) => { state.money.rows.splice(+v, 1); render(); },
  moneysave: () => {
    const x = state.money, rows = x.rows.map((r) => ({ label: r.label.trim(), amount: Number(String(r.amount).replace(",", ".")) }));
    if (rows.some((r) => !r.label)) return toast("Ponle un concepto a cada gasto");
    if (rows.some((r) => !(r.amount >= 0))) return toast("Revisa los montos");
    if (x.kind === "fixed") saveEdit("expenses", rows); else saveFin(x.key, { variable: rows });
    slideDown(() => { state.sheet = null; state.money = null; render(); toast("Gastos guardados"); });
  },
  salsave: () => {
    const x = state.money, sal = Object.fromEntries(Object.entries(x.sal).map(([k, v]) => [k, Number(String(v).replace(",", "."))]));
    if (Object.values(sal).some((n) => !(n >= 0))) return toast("Revisa los montos");
    saveFin(x.key, { salaries: sal });
    slideDown(() => { state.sheet = null; state.money = null; render(); toast("Sueldos guardados"); });
  },
  reppreset: (v) => { if (v === "rango" && state.rep.preset !== "rango") { const r = repRange(); state.rep.from = r.from; state.rep.to = r.to; } state.rep.preset = v; render(); },
  svccat: (v) => { state.draft.cat = v; render(); },
  addcat: () => {
    const el = document.getElementById("newCat"), name = (el && el.value || "").trim().replace(/\s+/g, " ");
    if (!name) return toast("Escribe el nombre de la categoría");
    const same = sheetCats().find((c) => c.toLowerCase() === name.toLowerCase());
    const c = same || name.charAt(0).toUpperCase() + name.slice(1);
    if (!same) state.newCats = [...(state.newCats || []), c];
    state.goneCats = (state.goneCats || []).filter((x) => x !== c);
    state.draft.cat = c; render();
    if (same) toast(`Ya existe: se eligió "${same}"`);
  },
  delcat: (v) => {
    const used = D().services.filter((o) => o.cat === v && o.id !== state.draft.id).length;
    if (used) return toast(`"${v}" la usan ${used} servicio${used > 1 ? "s" : ""}. Cámbialos de categoría primero.`);
    state.newCats = (state.newCats || []).filter((x) => x !== v);
    state.goneCats = [...(state.goneCats || []), v];
    if (state.draft.cat === v) state.draft.cat = "";
    render(); toast(`Categoría "${v}" borrada`);
  },
  newsvc: () => { state.newCats = []; state.goneCats = []; state.draft = { id: "_nuevo", name: "", desc: "", cat: state.cat !== "Todos" ? state.cat : categories()[0] || "", price: "", phases: [30], incompat: [] }; state.sheet = sheetService; render(); },
  editsvc: (v) => { state.newCats = []; state.goneCats = []; state.draft = JSON.parse(JSON.stringify(svc(v))); state.draft.incompat = D().services.filter((o) => incompatible(svc(v), o)).map((o) => o.id); state.sheet = sheetService; render(); },
  savesvc: () => saveService(),
  delsvc: () => {
    if (!confirm(`¿Eliminar "${state.draft.name}"?`)) return;
    const id = state.draft.id;
    saveEdit("services", D().services.filter((x) => x.id !== id).map((x) => ({ ...x, incompat: (x.incompat || []).filter((y) => y !== id) })));
    saveEdit("team", D().team.map((m) => ({ ...m, skills: m.skills.filter((y) => y !== id) })));
    state.cart = state.cart.filter((x) => x !== id);
    state.sheet = null; state.draft = null; render(); toast("Servicio eliminado");
  },
  addphase: () => { state.draft.phases.push(30, 15); render(); },
  delphase: (v) => { state.draft.phases.splice(Number(v), 2); render(); },
  editbiz: () => {
    const d = D();
    state.bizDraft = { business: d.business, tagline: d.tagline || "", about: d.about || "", phone: d.phone, address: d.address, lat: d.lat ?? -17.3895, lng: d.lng ?? -66.1568 };
    state.sheet = sheetBizInfo; render();
  },
  savebiz: () => {
    const x = state.bizDraft, phone = normPhone(x.phone);
    if (!x.business.trim()) return toast("Ponle un nombre al negocio");
    if (phone.length < 11) return toast("Pon el WhatsApp del negocio (8 dígitos)");
    if (!x.address.trim()) return toast("Marca la ubicación o escribe la dirección");
    Object.entries({ business: x.business.trim(), tagline: x.tagline.trim(), about: x.about.trim(), phone, address: x.address.trim(), lat: x.lat, lng: x.lng })
      .forEach(([k, v]) => saveEdit(k, v));
    mapBind.api = null;
    slideDown(() => { state.sheet = null; state.bizDraft = null; render(); toast("Datos del negocio guardados"); });
  },
  svcres: (v) => { const l = state.draft.uses || []; state.draft.uses = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; render(); },
  editres: () => { state.res = JSON.parse(JSON.stringify(resList())); state.sheet = sheetResources; render(); },
  addres: () => { state.res.push({ id: "r" + Date.now().toString(36), name: "", qty: 1 }); render(); },
  delres: (v) => { state.res.splice(+v, 1); render(); },
  saveres: () => {
    const list = state.res.map((r) => ({ ...r, name: r.name.trim(), qty: Math.floor(Number(r.qty)) }));
    if (list.some((r) => !r.name)) return toast("Ponle nombre a cada recurso");
    if (list.some((r) => !(r.qty >= 1))) return toast("La cantidad debe ser 1 o más");
    saveEdit("resources", list);
    const ids = list.map((r) => r.id); // los servicios dejan de usar los recursos borrados
    if (D().services.some((s) => (s.uses || []).some((u) => !ids.includes(u))))
      saveEdit("services", D().services.map((s) => ({ ...s, uses: (s.uses || []).filter((u) => ids.includes(u)) })));
    slideDown(() => { state.sheet = null; state.res = null; render(); toast("Recursos guardados"); });
  },
  incompat: (v) => { const l = state.draft.incompat || []; state.draft.incompat = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; render(); },
  editself: (v) => { state.selfEdit = true; state.draft = empDraft(member(v)); state.sheet = sheetEmployee; render(); },
  editemp: (v) => { state.selfEdit = false; state.draft = empDraft(member(v)); state.sheet = sheetEmployee; render(); },
  newemp: () => { state.selfEdit = false; state.draft = empDraft({ id: "e" + Date.now().toString(36), name: "", role: "", bio: "", email: "", phone: "", color: "#888888", photo: "", skills: [], schedule: Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [i, bizWeek(i)])) }); state.sheet = sheetEmployee; render(); },
  skill: (v) => { const k = state.draft.skills; state.draft.skills = k.includes(v) ? k.filter((x) => x !== v) : [...k, v]; render(); },
  saveemp: () => saveEmployee(),
  resetdemo: () => {
    if (!confirm("¿Volver a los datos de ejemplo? Se borran los cambios, fotos subidas y el orden de categorías de este negocio.")) return;
    delete edits[theme]; localStorage.setItem("edits", JSON.stringify(edits));
    Object.keys(uploads).forEach((k) => k.startsWith(theme + ":") && delete uploads[k]); localStorage.setItem("uploads", JSON.stringify(uploads));
    delete catOrder[theme]; localStorage.setItem("catOrder", JSON.stringify(catOrder));
    Object.assign(state, { cart: [], slot: null, who: { main: null, extra: {} }, plan: null, cat: "Todos" });
    render(); toast("Datos de ejemplo restaurados");
  },
  close: () => {
    const back = state.prevSheet; state.prevSheet = null;
    if (back) { state.sheet = back; render(); } else slideDown(() => { state.sheet = null; render(); });
  },
  cropok: () => cropSave(),
  cropcancel: () => cropClose(),
  copylink: (v) => {
    const slug = bizSlug();
    navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/cliente`);
    toast(`Enlace de ${slug} copiado`);
  },
};

document.addEventListener("click", (e) => {
  if (skipClick) { skipClick = false; return; }
  const el = e.target.closest("[data-act]");
  if (!el) return;
  if (el.dataset.act === "close" && e.target !== el) return;
  actions[el.dataset.act]?.(el.dataset.v);
});

render();
