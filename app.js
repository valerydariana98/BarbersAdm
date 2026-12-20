/* ==========================================================
   PROTOTIPO · App de reservas para barberías y salones
   HTML + CSS + JS sin dependencias. Navegación por #hash:
     #/                  inicio (elegir tema y rol)
     #/cliente/1..4      reserva del cliente
     #/empleado          calendario del empleado
     #/login             ingreso del administrador
     #/admin/<pestaña>   inicio | agenda | servicios | equipo | mas
   ========================================================== */

const app = document.getElementById("app");
// Tema: ?tema=salon o ?tema=barber en la URL, si no, el último elegido
const qTheme = new URLSearchParams(location.search).get("tema");
let theme = (qTheme && DATA[qTheme] && qTheme) || localStorage.getItem("theme") || "barber";
document.documentElement.dataset.theme = theme;

const state = {
  cart: [], cat: "Todos", assign: {}, day: 0, slot: null,
  name: "", phone: "", empDay: new Date().getDate(), empId: "e1",
  agendaDay: 0, masTab: "reportes", sheet: null,
};

const D = () => DATA[theme];
const svc = (id) => D().services.find((s) => s.id === id);
const member = (id) => D().team.find((m) => m.id === id);
const total = (s) => s.active + s.wait + s.after;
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
  today: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15" r="2"/>',
};
const CAT_ICON = { Cabello: "scissors", Barba: "razor", Extras: "star", Color: "drop", "Uñas": "hand", "Cejas y pestañas": "eye", Spa: "leaf" };
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

/* ---------- Lógica de tiempos muertos ----------
   Cada servicio tiene trabajo inicial + espera + trabajo final.
   La espera (ej. las 3 h del lifting, el remojo del pedicure)
   es tiempo libre: ahí se acomoda cualquier otro servicio.
   Lo que no cabe en una espera va al final, en fila. */
function plan(ids) {
  const list = ids.map(svc).sort((a, b) => b.wait - a.wait); // primero los que tienen espera
  const bars = [];
  const gaps = []; // ventanas libres [inicio, fin]
  let end = 0;
  list.forEach((s) => {
    const len = total(s);
    const i = gaps.findIndex(([a, b]) => b - a >= len);
    let start;
    if (i >= 0) {
      const [a, b] = gaps[i];
      start = a;
      gaps.splice(i, 1);
      if (b - (a + len) > 0) gaps.push([a + len, b]);
    } else {
      start = end;
      end = start + len;
    }
    if (s.wait) gaps.push([start + s.active, start + s.active + s.wait]);
    bars.push({ s, start });
  });
  bars.sort((a, b) => a.start - b.start);
  const naive = list.reduce((a, s) => a + total(s), 0);
  return { bars, end, naive, saved: naive - end, price: list.reduce((a, s) => a + s.price, 0) };
}

/* Datos simulados de reservas (deterministas) */
function apptsFor(memberId, date) {
  const m = member(memberId);
  const n = seed(memberId, date.toDateString()) % 4;
  const out = [];
  let hour = 9 + (seed(date.getDate(), memberId) % 2);
  for (let i = 0; i < n; i++) {
    const s = svc(m.skills[seed(i, memberId, date.getDate()) % m.skills.length]);
    const c = D().clients[seed(i, date.getDate(), memberId) % D().clients.length];
    out.push({ time: `${String(hour).padStart(2, "0")}:${i % 2 ? "30" : "00"}`, s, client: c, member: m });
    hour += 1 + Math.ceil(total(s) / 60);
  }
  return out;
}

/* ---------- Router ---------- */
function go(hash) { location.hash = hash; }
window.addEventListener("hashchange", () => { state.sheet = null; render(); window.scrollTo(0, 0); });

function render() {
  const [route = "", sub] = location.hash.replace(/^#\/?/, "").split("/");
  const views = { "": vLanding, cliente: vCliente, empleado: vEmpleado, login: vLogin, admin: vAdmin };
  app.innerHTML = (views[route] || vLanding)(sub) + (state.sheet ? state.sheet() : "");
  document.querySelector('meta[name="theme-color"]').content = theme === "barber" ? "#0d0d0f" : "#fbf5ee";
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

const themeSwitch = () => `
  <div class="theme-switch">
    <button class="${theme === "barber" ? "on" : ""}" data-act="theme" data-v="barber">Barbería</button>
    <button class="${theme === "salon" ? "on" : ""}" data-act="theme" data-v="salon">Salón</button>
  </div>`;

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
    <div class="hero"><div class="brand">
      <div class="brand-mark">${d.mark}</div>
      <div><h1 style="font-size:1.5rem">${d.business}</h1><p class="muted small">${d.tagline}</p></div>
    </div></div>
    <div class="screen stack">
      <p class="small muted">Elige el estilo del negocio</p>
      ${themeSwitch()}
      <div class="section-title"><h2>¿Cómo quieres ingresar?</h2></div>
      ${role("#/cliente/1", "scissors", "Ingreso como cliente", "Enlace público del negocio: reserva tu cita")}
      ${role("#/empleado", "cal", "Ingreso como empleado", "Enlace personal: tu calendario del mes", "acc")}
      ${role("#/login", "shield", "Ingreso como administrador", "Usuario y contraseña: gestiona tu negocio")}
      <p class="small muted center mt">Prototipo de alta fidelidad · datos de ejemplo</p>
    </div>`;
}

/* ==========================================================
   CLIENTE
   ========================================================== */
function vCliente(step = "1") {
  step = Number(step) || 1;
  const steps = `<div class="steps">${[1, 2, 3, 4].map((i) => `<span class="${i <= step ? "on" : ""}"></span>`).join("")}</div>`;
  const back = step === 1 ? "#/" : `#/cliente/${step - 1}`;
  const titles = ["", "Elige tus servicios", "Profesional y horario", "Tus datos", "¡Reserva lista!"];
  return topbar(titles[step], back) + steps + [null, cStep1, cStep2, cStep3, cStep4][step]();
}

function cStep1() {
  const d = D();
  const cats = ["Todos", ...new Set(d.services.map((s) => s.cat))];
  const list = d.services.filter((s) => state.cat === "Todos" || s.cat === state.cat);
  const p = plan(state.cart);
  return `
    <div class="screen">
      <div class="card row" style="margin-bottom:14px">
        <div class="brand-mark" style="width:44px;height:44px;font-size:1rem">${d.mark}</div>
        <div class="grow"><b>${d.business}</b><p class="small muted">${d.address}</p></div>
      </div>
      <div class="tabs-scroll">${cats.map((c) => `<button class="pill ${c === state.cat ? "on" : ""}" data-act="cat" data-v="${c}">${c}</button>`).join("")}</div>
      <div class="stack mt">
        ${list.map((s) => `
          <div class="card tap svc ${state.cart.includes(s.id) ? "selected" : ""}" data-act="toggle" data-v="${s.id}">
            <div class="svc-icon">${icon(CAT_ICON[s.cat] || "star")}</div>
            <div class="grow">
              <h3>${s.name}</h3>
              <p class="small muted">${icon("clock").replace("<svg", '<svg style="width:12px;height:12px;vertical-align:-1px"')} ${mins(total(s))}${s.wait ? ` · ${mins(s.wait)} de espera` : ""}</p>
              <div class="chips" style="margin-top:6px">
                ${s.beds ? `<span class="chip">Máx. ${s.beds} a la vez</span>` : ""}
              </div>
            </div>
            <div style="text-align:right"><div class="price">${money(s.price)}</div><div class="check" style="margin:8px 0 0 auto">${icon("check")}</div></div>
          </div>`).join("")}
      </div>
    </div>
    <div class="footer-cta">
      <div class="sum"><span>${state.cart.length} servicio(s) · ${mins(p.end || 0)}</span><b>${money(p.price)}</b></div>
      <button class="btn" ${state.cart.length ? "" : "disabled"} onclick="go('#/cliente/2')">Continuar</button>
    </div>`;
}

function gantt(p, assign) {
  return `<div class="gantt">${p.bars.map(({ s, start }) => {
    const pct = (v) => (v / p.end) * 100;
    const m = member(assign[s.id]);
    return `<div class="gantt-row"><span>${s.name}<br><small class="muted">${m ? m.name.split(" ")[0] : "Sin asignar"}</small></span><div class="gantt-track">
      <div class="seg" style="left:${pct(start)}%;width:${pct(s.active)}%"></div>
      ${s.wait ? `<div class="seg wait" style="left:${pct(start + s.active)}%;width:${pct(s.wait)}%"></div>` : ""}
      ${s.after ? `<div class="seg" style="left:${pct(start + s.active + s.wait)}%;width:${pct(s.after)}%"></div>` : ""}
    </div></div>`; }).join("")}
    <div class="legend"><span><i></i>Trabajo</span><span><i class="wait"></i>Espera (se hacen otros servicios)</span></div>
  </div>`;
}

/* ---------- Horarios ---------- */
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
// Tramos en que la profesional está ocupada (la espera queda libre)
const workParts = (s, start) => [[start, start + s.active], [start + s.active + s.wait, start + total(s)]].filter(([a, b]) => b > a);

/* Asignación por defecto: una sola persona si alguien sabe todo;
   si no, se reparte entre el menor número de profesionales */
function autoAssign(ids) {
  const team = D().team;
  const one = team.find((m) => ids.every((id) => m.skills.includes(id)));
  if (one) return Object.fromEntries(ids.map((id) => [id, one.id]));
  const out = {}; let left = [...ids];
  while (left.length) {
    const best = team.map((m) => ({ m, n: left.filter((id) => m.skills.includes(id)).length })).sort((a, b) => b.n - a.n)[0];
    if (!best || !best.n) break;
    left.filter((id) => best.m.skills.includes(id)).forEach((id) => (out[id] = best.m.id));
    left = left.filter((id) => !out[id]);
  }
  return out;
}
function assignment() {
  const auto = autoAssign(state.cart);
  state.assign = Object.fromEntries(state.cart.map((id) => {
    const cur = state.assign[id];
    return [id, cur && member(cur).skills.includes(id) ? cur : auto[id]];
  }));
  return state.assign;
}

/* Horarios de inicio en que TODAS las profesionales asignadas
   están libres en sus tramos de trabajo ese día */
function freeSlots(date, p, assign) {
  const busy = {};
  Object.values(assign).forEach((id) => { if (id && !busy[id]) busy[id] = apptsFor(id, date).flatMap((a) => workParts(a.s, toMin(a.time))); });
  const now = new Date();
  const nowMin = date.toDateString() === now.toDateString() ? now.getHours() * 60 + now.getMinutes() : 0;
  const out = [];
  for (let t = 9 * 60; t + p.end <= 20 * 60; t += 30) {
    const ok = t > nowMin && p.bars.every(({ s, start }) =>
      workParts(s, t + start).every(([a, b]) => !(busy[assign[s.id]] || []).some(([x, y]) => a < y && x < b)));
    out.push({ time: toTime(t), ok });
  }
  return out;
}

/* Itinerario con horas reales: quién hace qué y cuándo */
function itinerary(p, assign, slot) {
  const t0 = toMin(slot);
  return p.bars.map(({ s, start }) => ({
    s, m: member(assign[s.id]),
    from: toTime(t0 + start), to: toTime(t0 + start + total(s)),
    waitFrom: s.wait ? toTime(t0 + start + s.active) : null,
    waitTo: s.wait ? toTime(t0 + start + s.active + s.wait) : null,
  }));
}

function selDate() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + state.day); }

function cStep2() {
  if (!state.cart.length) return `<div class="screen"><p>Primero elige un servicio.</p></div>`;
  const p = plan(state.cart);
  const assign = assignment();
  const people = [...new Set(Object.values(assign).filter(Boolean))];
  const today = new Date();
  const days = Array.from({ length: 10 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
  const slots = freeSlots(days[state.day], p, assign);
  if (state.slot && !slots.find((x) => x.time === state.slot && x.ok)) state.slot = null;
  const it = state.slot ? itinerary(p, assign, state.slot) : [];
  return `
    <div class="screen">
      <div class="card">
        <div class="row between"><b>Duración total</b><span class="chip primary">${mins(p.end)}</span></div>
        ${p.saved > 0 ? `<p class="small muted" style="margin:6px 0 12px">Aprovechamos los tiempos de espera y ahorras <b style="color:var(--text)">${mins(p.saved)}</b></p>` : '<div style="height:12px"></div>'}
        ${gantt(p, assign)}
      </div>

      <div class="section-title"><h2>¿Quién te hace cada servicio?</h2></div>
      <p class="small muted" style="margin:-4px 0 10px">${people.length === 1 ? `${member(people[0]).name} puede hacerte todo.` : `Te atienden ${people.length} profesionales. Puedes cambiar a quien quieras.`}</p>
      <div class="stack">
        ${state.cart.map((id) => {
          const s = svc(id);
          const can = D().team.filter((m) => m.skills.includes(id));
          return `<div class="card">
            <div class="row between"><b>${s.name}</b><span class="small muted">${mins(total(s))}</span></div>
            <div class="chips" style="margin-top:10px">${can.length ? can.map((m) => `
              <button class="pill who ${assign[id] === m.id ? "on" : ""}" data-act="assign" data-v="${id}:${m.id}">
                <span class="dot" style="background:${m.color}"></span>${m.name.split(" ")[0]}</button>`).join("") : '<span class="small muted">Nadie del equipo hace este servicio</span>'}</div>
          </div>`; }).join("")}
      </div>

      <div class="section-title"><h2>Día</h2><span class="small muted">${MONTHS[days[state.day].getMonth()]}</span></div>
      <div class="tabs-scroll">${days.map((d, i) => `<button class="day ${i === state.day ? "on" : ""}" data-act="day" data-v="${i}"><small>${i === 0 ? "Hoy" : DAYS[d.getDay()]}</small><b>${d.getDate()}</b></button>`).join("")}</div>

      <div class="section-title"><h2>Horarios disponibles</h2><span class="small muted">${slots.filter((x) => x.ok).length} libres</span></div>
      ${slots.some((x) => x.ok)
        ? `<div class="slots">${slots.map((x) => `<button class="slot ${x.ok ? "" : "off"} ${state.slot === x.time ? "on" : ""}" data-act="slot" data-v="${x.time}">${x.time}</button>`).join("")}</div>`
        : `<div class="card center muted small">No hay horario en que ${people.length > 1 ? "todas estén libres" : "esté libre"} este día. Prueba otro día o cambia de profesional.</div>`}

      ${it.length ? `
        <div class="section-title"><h2>Tu itinerario</h2></div>
        <div class="stack">${it.map((x) => `
          <div class="card appt"><div class="appt-time">${x.from}<br><span class="small muted">${x.to}</span></div>
            <div class="appt-body" style="border-color:${x.m ? x.m.color : "var(--line)"}"><h3>${x.s.name}</h3>
              <p class="small muted">Con ${x.m ? x.m.name : "por asignar"}</p>
              ${x.waitFrom ? `<p class="small muted" style="margin-top:4px">Espera de ${x.waitFrom} a ${x.waitTo}</p>` : ""}</div></div>`).join("")}</div>` : ""}
      <div class="footer-space"></div>
    </div>
    <div class="footer-cta">
      <div class="sum"><span>${state.slot ? `${DAYS[days[state.day].getDay()]} ${days[state.day].getDate()} · ${state.slot} a ${toTime(toMin(state.slot) + p.end)}` : "Elige un horario"}</span><b>${money(p.price)}</b></div>
      <button class="btn" ${state.slot ? "" : "disabled"} onclick="go('#/cliente/3')">Continuar</button>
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
  const d = D(); const p = plan(state.cart); const date = selDate();
  const it = itinerary(p, state.assign, state.slot || "09:00");
  return `*Reserva confirmada* en ${d.business}\n\nNombre: ${state.name || "Cliente"}\nFecha: ${DAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}\n\n${it.map((x) => `${x.from} ${x.s.name} con ${x.m ? x.m.name.split(" ")[0] : "por asignar"}`).join("\n")}\n\nTermina: ${toTime(toMin(state.slot || "09:00") + p.end)}\nTotal: ${money(p.price)}\nDirección: ${d.address}`;
}

function cStep4() {
  const p = plan(state.cart); const date = selDate();
  const it = itinerary(p, state.assign, state.slot || "09:00");
  const wa = `https://wa.me/591${(state.phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(waText())}`;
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
   EMPLEADO
   ========================================================== */
function vEmpleado(tab = "mes") {
  const m = member(state.empId) || D().team[0];
  const now = new Date();
  const y = now.getFullYear(), mo = now.getMonth();
  const first = new Date(y, mo, 1).getDay();
  const daysIn = new Date(y, mo + 1, 0).getDate();
  const sel = new Date(y, mo, state.empDay);
  const list = apptsFor(m.id, sel);
  const nav = bottomNav([
    { id: "mes", href: "#/empleado/mes", icon: "cal", label: "Mi mes" },
    { id: "hoy", href: "#/empleado/hoy", icon: "today", label: "Hoy" },
    { id: "perfil", href: "#/empleado/perfil", icon: "user", label: "Perfil" },
  ], tab);

  const header = `
    <header class="topbar"><div class="avatar" style="background:${m.color}">${initials(m.name)}</div>
      <div class="grow"><b>${m.name}</b><p class="small muted">${D().business}</p></div>
      <a class="icon-btn" href="#/" aria-label="Salir">${icon("out")}</a></header>`;

  const apptList = (arr) => arr.length ? arr.map((a) => `
      <div class="card appt"><div class="appt-time">${a.time}</div>
        <div class="appt-body"><h3>${a.s.name}</h3><p class="small muted">${a.client} · ${mins(total(a.s))}</p>
        ${a.s.wait ? `<span class="chip accent" style="margin-top:6px">${mins(a.s.wait)} libre en espera</span>` : ""}</div></div>`).join("")
    : `<div class="card center muted">Sin reservas este día</div>`;

  if (tab === "hoy") {
    return header + `<div class="screen"><h2>Hoy, ${now.getDate()} de ${MONTHS[mo]}</h2><div class="stack mt">${apptList(apptsFor(m.id, now))}</div></div>` + nav;
  }
  if (tab === "perfil") {
    return header + `<div class="screen stack center">
      <div class="avatar lg" style="background:${m.color};margin:10px auto">${initials(m.name)}</div>
      <h2>${m.name}</h2><p class="muted">${m.role}</p>
      <div class="card" style="text-align:left"><b>Servicios que realizo</b><div class="chips mt">${m.skills.map((id) => `<span class="chip primary">${svc(id).name}</span>`).join("")}</div></div>
      <div class="card" style="text-align:left"><b>Ver como</b><p class="small muted">Solo en el prototipo: cambia de empleado</p>
        <div class="chips mt">${D().team.map((t) => `<button class="pill ${t.id === m.id ? "on" : ""}" data-act="emp" data-v="${t.id}">${t.name.split(" ")[0]}</button>`).join("")}</div></div>
      <p class="small muted">Acceso de solo lectura mediante tu enlace personal</p></div>` + nav;
  }

  let cells = "";
  for (let i = 0; i < first; i++) cells += `<div class="cal-day empty"></div>`;
  for (let d = 1; d <= daysIn; d++) {
    const n = apptsFor(m.id, new Date(y, mo, d)).length;
    cells += `<button class="cal-day ${d === state.empDay ? "on" : ""} ${d === now.getDate() ? "today" : ""}" data-act="empday" data-v="${d}">${d}<span class="dots">${"<i></i>".repeat(n)}</span></button>`;
  }
  const monthCount = Array.from({ length: daysIn }, (_, i) => apptsFor(m.id, new Date(y, mo, i + 1)).length).reduce((a, b) => a + b, 0);
  return header + `
    <div class="screen">
      <div class="row between"><h2 style="text-transform:capitalize">${MONTHS[mo]} ${y}</h2><span class="chip primary">${monthCount} reservas</span></div>
      <div class="card mt"><div class="cal-head">${DAYS.map((d) => `<span>${d[0]}</span>`).join("")}</div><div class="cal-grid">${cells}</div></div>
      <div class="section-title"><h2>${DAYS[sel.getDay()]} ${state.empDay}</h2><span class="small muted">${list.length} citas</span></div>
      <div class="stack">${apptList(list)}</div>
    </div>` + nav;
}

/* ==========================================================
   ADMIN · LOGIN
   ========================================================== */
function vLogin() {
  return `
    <div class="screen login-wrap stack">
      <a class="icon-btn" href="#/">${icon("back")}</a>
      <div class="brand-mark" style="margin-top:20px">${D().mark}</div>
      <h1 style="font-size:1.8rem">Panel del negocio</h1>
      <p class="muted">Ingresa con tu usuario y contraseña</p>
      <label class="field mt"><span>Usuario</span><input class="input" value="admin@${theme === "barber" ? "elfilo" : "rosapastel"}.bo"></label>
      <label class="field"><span>Contraseña</span><input class="input" type="password" value="demo1234"></label>
      <button class="btn mt" onclick="go('#/admin/inicio')">Ingresar</button>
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
  <header class="topbar"><div class="brand-mark" style="width:38px;height:38px;font-size:.85rem;border-radius:10px">${D().mark}</div>
  <h1>${title}</h1>${right}</header>`;

function aInicio() {
  const d = D(); const now = new Date();
  const todays = d.team.flatMap((m) => apptsFor(m.id, now)).sort((a, b) => a.time.localeCompare(b.time));
  const income = todays.reduce((a, x) => a + x.s.price, 0);
  return adminHeader(d.business, `<button class="icon-btn" onclick="go('#/admin/mas')">${icon("bell")}</button>`) + `
    <div class="screen">
      <p class="muted small">Hola, hoy es ${DAYS[now.getDay()]} ${now.getDate()} de ${MONTHS[now.getMonth()]}</p>
      <div class="kpis mt">
        <div class="card kpi hl"><span class="small muted">Reservas hoy</span><div class="val">${todays.length}</div></div>
        <div class="card kpi"><span class="small muted">Ingreso estimado</span><div class="val">${money(income)}</div></div>
        <div class="card kpi"><span class="small muted">Ocupación</span><div class="val">${Math.min(95, 40 + todays.length * 6)}%</div></div>
        <div class="card kpi"><span class="small muted">Por volver</span><div class="val">${d.returning.length}</div></div>
      </div>

      <div class="section-title"><h2>Clientes que deberían volver</h2></div>
      <div class="stack">${d.returning.map((r) => `
        <div class="card row"><div class="avatar" style="background:var(--soft);color:var(--text)">${initials(r.name)}</div>
          <div class="grow"><b>${r.name}</b><p class="small muted">${r.service} · hace ${r.days} días</p></div>
          <a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/${r.phone}?text=${encodeURIComponent(`Hola ${r.name.split(" ")[0]}, ya toca tu ${r.service.toLowerCase()} en ${d.business}. ¿Te reservamos?`)}">Avisar</a>
        </div>`).join("")}</div>

      <div class="section-title"><h2>Próximas citas</h2><a class="small muted" href="#/admin/agenda">Ver agenda ›</a></div>
      <div class="stack">${todays.slice(0, 4).map((a) => `
        <div class="card appt"><div class="appt-time">${a.time}</div>
          <div class="appt-body" style="border-color:${a.member.color}"><h3>${a.s.name}</h3><p class="small muted">${a.client} · con ${a.member.name.split(" ")[0]}</p></div></div>`).join("") || '<div class="card muted center">Sin citas hoy</div>'}</div>
    </div>`;
}

function aAgenda() {
  const d = D(); const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
  const sel = days[state.agendaDay];
  const bedSvcs = d.services.filter((s) => s.beds);
  const all = d.team.flatMap((m) => apptsFor(m.id, sel));
  return adminHeader("Agenda general", `<button class="icon-btn" onclick="toast('Nueva reserva manual (próximamente)')">${icon("plus")}</button>`) + `
    <div class="screen">
      <div class="tabs-scroll">${days.map((x, i) => `<button class="day ${i === state.agendaDay ? "on" : ""}" data-act="aday" data-v="${i}"><small>${i === 0 ? "Hoy" : DAYS[x.getDay()]}</small><b>${x.getDate()}</b></button>`).join("")}</div>
      ${bedSvcs.length ? `<div class="card mt"><b class="small">Recursos limitados</b><div class="chips mt">${bedSvcs.map((s) => {
        const used = Math.min(s.beds, all.filter((a) => a.s.id === s.id).length);
        return `<span class="chip ${used >= s.beds ? "warn" : "accent"}">${s.name}: ${used}/${s.beds} camas</span>`; }).join("")}</div></div>` : ""}
      <div class="section-title"><h2>Por profesional</h2><span class="small muted">${all.length} citas</span></div>
      <div class="stack">${d.team.map((m) => {
        const list = apptsFor(m.id, sel);
        return `<div class="card lane" style="--c:${m.color}">
          <div class="row"><div class="avatar" style="background:${m.color};width:34px;height:34px;font-size:.75rem">${initials(m.name)}</div>
          <div class="grow"><b>${m.name}</b></div><span class="chip">${list.length ? list.length + " citas" : "Libre"}</span></div>
          ${list.map((a) => `<div class="block"><span><b>${a.time}</b> · ${a.s.name}</span><span class="muted">${a.client}</span></div>`).join("")}
          ${list.length < 3 ? `<div class="block" style="background:transparent;border:1px dashed var(--line)"><span class="muted">Espacios libres por la tarde</span></div>` : ""}
        </div>`; }).join("")}</div>
    </div>`;
}

function aServicios() {
  const d = D();
  return adminHeader("Catálogo", `<button class="icon-btn" data-act="newsvc">${icon("plus")}</button>`) + `
    <div class="screen">
      <p class="small muted">Define el trabajo y la espera de cada servicio. En la espera la profesional queda libre para otros servicios.</p>
      <div class="stack mt">${d.services.map((s) => `
        <div class="card">
          <div class="row"><div class="svc-icon">${icon(CAT_ICON[s.cat] || "star")}</div>
            <div class="grow"><b>${s.name}</b><p class="small muted">${s.cat} · ${mins(total(s))}</p></div>
            <div class="price">${money(s.price)}</div></div>
          <div class="phases">
            <span class="a" style="flex:${s.active}"></span>${s.wait ? `<span class="w" style="flex:${s.wait}"></span>` : ""}${s.after ? `<span class="a" style="flex:${s.after}"></span>` : ""}
          </div>
          <div class="chips" style="margin-top:10px">
            <span class="chip">${s.active} min trabajo</span>
            ${s.wait ? `<span class="chip accent">${s.wait} min espera (libre)</span>` : ""}
            ${s.beds ? `<span class="chip warn">${s.beds} camas</span>` : ""}
            ${s.returnDays ? `<span class="chip">Volver en ${s.returnDays} días</span>` : ""}
            <span class="chip">${d.team.filter((m) => m.skills.includes(s.id)).length} profesionales</span>
          </div>
        </div>`).join("")}</div>
    </div>`;
}

function sheetNewService() {
  return `<div class="sheet-bg" data-act="close"><div class="sheet" onclick="event.stopPropagation()">
    <div class="grab"></div><h2>Nuevo servicio</h2>
    <div class="stack mt">
      <label class="field"><span>Nombre</span><input class="input" placeholder="Ej. Uñas acrílicas"></label>
      <div class="row"><label class="field grow"><span>Precio (Bs)</span><input class="input" inputmode="numeric" placeholder="150"></label>
        <label class="field grow"><span>Categoría</span><select class="input">${[...new Set(D().services.map((s) => s.cat))].map((c) => `<option>${c}</option>`).join("")}</select></label></div>
      <div class="row"><label class="field grow"><span>Trabajo inicial</span><input class="input" placeholder="15 min"></label>
        <label class="field grow"><span>Espera</span><input class="input" placeholder="180 min"></label>
        <label class="field grow"><span>Trabajo final</span><input class="input" placeholder="15 min"></label></div>
      <div class="card row"><div class="grow"><b>Tiempo de espera</b><p class="small muted">Durante la espera la profesional queda libre para atender otro servicio</p></div><span class="chip accent">Automático</span></div>
      <div class="card row"><div class="grow"><b>Recurso limitado</b><p class="small muted">Camas o sillones disponibles</p></div><input class="input" style="width:70px" value="2"></div>
      <div class="card row"><div class="grow"><b>Recordar regreso</b><p class="small muted">Avisar a la clienta tras X días</p></div><input class="input" style="width:70px" value="30"></div>
      <button class="btn" data-act="savesvc">Guardar servicio</button>
    </div></div></div>`;
}

function aEquipo() {
  const d = D();
  return adminHeader("Equipo", `<button class="icon-btn" onclick="toast('Agregar empleado con foto (próximamente)')">${icon("plus")}</button>`) + `
    <div class="screen stack">
      ${d.team.map((m) => `
        <div class="card">
          <div class="row"><div class="avatar" style="background:${m.color}">${initials(m.name)}</div>
            <div class="grow"><b>${m.name}</b><p class="small muted">${m.role}</p></div>
            <button class="btn sm ghost" data-act="copylink" data-v="${m.id}">${icon("link").replace("<svg", '<svg style="width:16px;height:16px"')} Enlace</button></div>
          <p class="small muted mt" style="margin-top:12px">Sabe hacer</p>
          <div class="chips" style="margin-top:6px">${d.services.map((s) => `<span class="chip ${m.skills.includes(s.id) ? "primary" : ""}" style="${m.skills.includes(s.id) ? "" : "opacity:.45"}">${s.name}</span>`).join("")}</div>
        </div>`).join("")}
    </div>`;
}

function aMas() {
  const d = D(); const t = state.masTab;
  const tabs = `<div class="tabs-scroll">${[["reportes", "Reportes"], ["finanzas", "Finanzas"], ["plan", "Suscripción"]].map(([k, l]) => `<button class="pill ${t === k ? "on" : ""}" data-act="mas" data-v="${k}">${l}</button>`).join("")}</div>`;
  let body = "";
  if (t === "reportes") {
    const svcCounts = d.services.map((s) => ({ s, n: 5 + (seed(s.id, theme) % 40) })).sort((a, b) => b.n - a.n);
    const max = svcCounts[0].n;
    const teamCounts = d.team.map((m) => ({ m, n: 20 + (seed(m.id, theme, "x") % 60) })).sort((a, b) => b.n - a.n);
    const tmax = teamCounts[0].n;
    body = `
      <div class="card mt"><b>Servicios más solicitados</b><p class="small muted">Este mes</p>
        ${svcCounts.slice(0, 5).map(({ s, n }) => `<div class="bar-row"><span>${s.name}</span><div class="bar"><i style="width:${(n / max) * 100}%"></i></div><b>${n}</b></div>`).join("")}</div>
      <div class="card mt"><b>Profesional más solicitado</b>
        ${teamCounts.map(({ m, n }) => `<div class="bar-row"><span>${m.name.split(" ")[0]}</span><div class="bar acc"><i style="width:${(n / tmax) * 100}%"></i></div><b>${n}</b></div>`).join("")}</div>`;
  } else if (t === "finanzas") {
    const ingresos = d.services.reduce((a, s) => a + s.price * (5 + (seed(s.id, theme) % 40)), 0);
    const gastos = d.expenses.reduce((a, e) => a + e.amount, 0);
    body = `
      <div class="kpis mt">
        <div class="card kpi"><span class="small muted">Ingresos del mes</span><div class="val">${money(ingresos)}</div></div>
        <div class="card kpi"><span class="small muted">Gastos</span><div class="val">${money(gastos)}</div></div>
      </div>
      <div class="card kpi hl mt"><span class="small muted">Ganancia neta</span><div class="val">${money(ingresos - gastos)}</div></div>
      <div class="card mt"><b>Gastos fijos</b>${d.expenses.map((e) => `<div class="ticket"><div class="line"><span>${e.label}</span><span>${money(e.amount)}</span></div></div>`).join("")}
        <button class="btn ghost mt" onclick="toast('Agregar gasto (próximamente)')">+ Agregar gasto</button></div>`;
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

function aPerfil() {
  const d = D();
  return adminHeader("Perfil del negocio") + `<div class="screen">
      <div class="card center"><div class="brand-mark" style="margin:0 auto 10px;width:80px;height:80px;font-size:1.8rem">${d.mark}</div>
        <button class="btn sm ghost">Cambiar foto</button></div>
      <div class="stack mt">
        <label class="field"><span>Nombre del negocio</span><input class="input" value="${d.business}"></label>
        <label class="field"><span>Descripción</span><textarea class="input" rows="2">${d.tagline}</textarea></label>
        <label class="field"><span>Dirección</span><input class="input" value="${d.address}"></label>
        <label class="field"><span>WhatsApp del negocio</span><input class="input" value="+${d.phone}"></label>
        <div class="card row"><div class="grow"><b>Enlace para clientes</b><p class="small muted">reservas.app/${theme === "barber" ? "elfilo" : "rosapastel"}</p></div><button class="btn sm" data-act="copylink" data-v="public">Copiar</button></div>
        <button class="btn" onclick="toast('Perfil guardado')">Guardar cambios</button>
        <a class="btn ghost" href="#/">Cerrar sesión</a>
      </div></div>`;
}

/* ---------- Acciones (clics delegados) ---------- */
const actions = {
  theme: (v) => { theme = v; localStorage.setItem("theme", v); document.documentElement.dataset.theme = v; state.cart = []; state.slot = null; state.assign = {}; render(); },
  cat: (v) => { state.cat = v; render(); },
  toggle: (v) => { state.cart = state.cart.includes(v) ? state.cart.filter((x) => x !== v) : [...state.cart, v]; render(); },
  assign: (v) => { const [sid, mid] = v.split(":"); state.assign[sid] = mid; render(); },
  day: (v) => { state.day = Number(v); state.slot = null; render(); },
  slot: (v) => { state.slot = v; render(); },
  reset: () => { Object.assign(state, { cart: [], assign: {}, day: 0, slot: null, name: "", phone: "" }); go("#/cliente/1"); },
  empday: (v) => { state.empDay = Number(v); render(); },
  emp: (v) => { state.empId = v; render(); },
  aday: (v) => { state.agendaDay = Number(v); render(); },
  mas: (v) => { state.masTab = v; render(); },
  newsvc: () => { state.sheet = sheetNewService; render(); },
  savesvc: () => { state.sheet = null; render(); toast("Servicio guardado (demo)"); },
  close: () => { state.sheet = null; render(); },
  copylink: (v) => {
    const slug = theme === "barber" ? "elfilo" : "rosapastel";
    const url = v === "public" ? `${location.origin}${location.pathname}#/cliente/1` : `${location.origin}${location.pathname}#/empleado`;
    navigator.clipboard?.writeText(url);
    toast(v === "public" ? `Enlace de ${slug} copiado` : "Enlace personal copiado");
  },
};

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  if (el.dataset.act === "close" && e.target !== el) return;
  actions[el.dataset.act]?.(el.dataset.v);
});

render();
