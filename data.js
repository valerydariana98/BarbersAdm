/* ==========================================================
   DATOS DEL PROTOTIPO
   Todo lo que se ve en pantalla sale de aquí. Cambia nombres,
   precios, servicios o equipo y recarga la página.
   (Lo que se edite desde el panel se guarda en el navegador y
   tiene prioridad; en Perfil → "Restablecer datos de ejemplo"
   se vuelve a esto.)
   ----------------------------------------------------------
   Campos de un servicio:
     phases   tiempos en minutos, alternando TRABAJO y ESPERA,
              siempre empieza y termina con trabajo:
                [30]                 solo trabajo
                [15, 180, 15]        trabajo, espera, trabajo
                [40, 40, 20, 20, 15] trabajo, espera, trabajo, espera, trabajo
              En la espera el profesional queda libre y ahí se hace
              otro servicio del cliente (si es compatible).
     incompat ids de servicios que NO se pueden hacer al mismo
              tiempo (ej. tinte y corte). Se hacen uno después del otro.
     uses     ids de los recursos limitados que ocupa (sillas, camillas…)
     returnDays  días tras los que el cliente debería volver
     desc     descripción corta que ve el cliente
     img      foto del servicio (URL). Desde el panel se puede subir otra.
   Campos de un empleado:
     photo    foto (URL)     bio   lo que mejor sabe hacer
     email, phone  su usuario para ingresar (correo o teléfono). Ahí le llegan
              el usuario, la contraseña temporal y el enlace de ingreso.
     skills   ids de los servicios que sabe hacer
     schedule horario semanal: { 0: domingo … 6: sábado } → ["09:00", "19:00"]
              o null si ese día no trabaja
     daysOff  días especiales: [{ date: "2026-12-24" }] = no trabaja ese día;
              [{ date, hours: ["14:00", "18:00"] }] = horario distinto ese día
   Del negocio:
     hours    horario de atención semanal (mismo formato que schedule).
              Nadie del equipo trabaja fuera de él.
     expenses gastos fijos de cada mes   variableSample  gastos variables de ejemplo
     salaries sueldo base de cada empleado (se puede cambiar mes a mes)
     closures días especiales del negocio: [{ date }] = cerrado (feriados…);
              [{ date, hours: ["10:00", "14:00"] }] = horario distinto ese día
     resources recursos limitados: [{ id, name, qty }] (ej. 6 sillas, 2 camillas).
              Nunca se reservan más servicios a la vez de los que hay.
   ========================================================== */

// Fotos de ejemplo (Unsplash). Cambia el id o pon cualquier URL de imagen.
const U = (id) => `https://images.unsplash.com/photo-${id}?w=800&q=70&auto=format&fit=crop`;
// Fechas de ejemplo relativas a hoy (para que el prototipo siempre tenga datos cerca)
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };
const THIS_YEAR = new Date().getFullYear();
// Horarios semanales de ejemplo
const H = (a, b) => [a, b];
const WEEK = (h, ...off) => Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, off.includes(i) ? null : h]));

// Fotos de servicios: SIEMPRE cuadradas (800×800)
const Q = (id) => `https://images.unsplash.com/photo-${id}?w=800&h=800&q=70&auto=format&fit=crop`;
const L = (id) => `https://images.unsplash.com/photo-${id}?w=300&h=300&q=70&auto=format&fit=crop`;
const F = (id) => `https://images.unsplash.com/photo-${id}?w=400&h=400&q=70&auto=format&fit=crop&crop=faces`;

const DATA = {
  barber: {
    business: "Barbería El Filo",
    tagline: "Cortes clásicos, fades y barba",
    about: "Barbería de barrio con más de 10 años de oficio. Cortes clásicos y modernos, fades a navaja y el ritual completo de barba con toalla caliente. Ven con cita y sin esperas.",
    address: "Av. América #123, Cochabamba",
    lat: -17.3781, lng: -66.1569,
    phone: "59170000000",
    mark: "EF",
    logo: "img/logo-elfilo-c.png",  // foto de perfil del negocio (hay opciones -a, -b, -c en img/); vacío = iniciales
    cover: U("1585747860715-2ba37e788b70"),
    services: [
      { id: "corte", name: "Corte clásico", desc: "Corte a tijera y máquina, lavado y peinado con producto.", img: Q("1622286342621-4bd786c2447c"), cat: "Cabello", price: 40, phases: [30], incompat: ["fade"], uses: ["sillas"] },
      { id: "fade", name: "Fade / degradado", desc: "Degradado bajo, medio o alto con acabado a navaja.", img: Q("1593702275687-f8b402bf1fb5"), cat: "Cabello", price: 50, phases: [40], incompat: ["corte"], uses: ["sillas"] },
      { id: "barba", name: "Perfilado de barba", desc: "Rebajado, perfilado de líneas y aceite para barba.", img: Q("1532710093739-9470acff878f"), cat: "Barba", price: 30, phases: [20], incompat: ["toalla"], uses: ["sillas"] },
      { id: "toalla", name: "Afeitado toalla caliente", desc: "Afeitado clásico a navaja con toallas calientes y bálsamo.", img: Q("1503951914875-452162b0f3f1"), cat: "Barba", price: 45, phases: [30], incompat: ["barba"], uses: ["sillas"] },
      { id: "cejas", name: "Cejas con navaja", desc: "Limpieza y definición de cejas con navaja.", img: Q("1599351431202-1e0f0137899a"), cat: "Extras", price: 15, phases: [10], uses: ["sillas"] },
      { id: "tinte", name: "Tinte / cubrecanas", desc: "Color uniforme para cubrir canas, aspecto natural.", img: Q("1567894340315-735d7c361db0"), cat: "Color", price: 80, phases: [20, 30, 10], incompat: ["corte", "fade"], uses: ["sillas", "lavacabezas"] },
      { id: "mascarilla", name: "Mascarilla negra", desc: "Mascarilla de carbón para limpiar poros y quitar puntos negros.", img: Q("1596728325488-58c87691e9af"), cat: "Extras", price: 25, phases: [5, 15, 5], uses: ["sillas"] },
    ],
    team: [
      { id: "e1", name: "Carlos Rojas", email: "carlos.rojas@ejemplo.com", phone: "59170011001", role: "Barbero senior", color: "#d7263d", photo: F("1506794778202-cad84cf45f1d"), bio: "15 años de oficio. Lo mío son los cortes clásicos y el afeitado a navaja con toalla caliente. También manejo color y cubrecanas.", schedule: WEEK(H("09:00", "19:00"), 0), daysOff: [{ date: inDays(9) }], skills: ["corte", "fade", "barba", "toalla", "tinte"] },
      { id: "e2", name: "Diego Vargas", email: "diego.vargas@ejemplo.com", phone: "59170011002", role: "Barbero", color: "#1f5fbf", photo: F("1507003211169-0a1dd7228f2d"), bio: "Especialista en fades y diseños a máquina. Si quieres algo moderno y prolijo, soy tu barbero.", schedule: { ...WEEK(H("10:00", "20:00"), 1), 0: H("10:00", "14:00") }, daysOff: [{ date: inDays(2) }, { date: inDays(3) }], skills: ["corte", "fade", "cejas", "mascarilla"] },
      { id: "e3", name: "Mateo Quispe", email: "mateo.quispe@ejemplo.com", phone: "59170011003", role: "Barbero", color: "#e9e9e9", photo: F("1500648767791-00dcc994a43e"), bio: "Barbas bien cuidadas, cejas a navaja y tintes de aspecto natural. Detallista y tranquilo.", schedule: { ...WEEK(H("09:00", "18:00"), 0), 6: H("09:00", "14:00") }, daysOff: [{ date: inDays(5), hours: ["13:00", "18:00"] }], skills: ["corte", "barba", "cejas", "mascarilla", "tinte"] },
    ],
    clients: ["Juan P.", "Luis M.", "Andrés C.", "Miguel T.", "Jorge R.", "Pablo S.", "Bruno A."],
    returning: [
      { name: "Luis Mendoza", service: "Fade / degradado", days: 21, phone: "59171111111" },
      { name: "Andrés Claros", service: "Tinte / cubrecanas", days: 30, phone: "59172222222" },
    ],
    hours: { ...WEEK(H("09:00", "20:00")), 0: H("10:00", "14:00") },
    resources: [{ id: "sillas", name: "Sillas", qty: 3 }, { id: "lavacabezas", name: "Lavacabezas", qty: 1 }],
    closures: [{ date: `${THIS_YEAR}-12-25` }, { date: `${THIS_YEAR + 1}-01-01` }],
    expenses: [ { label: "Alquiler", amount: 2500 }, { label: "Luz y agua", amount: 380 }, { label: "Internet", amount: 150 } ],
    variableSample: [ { label: "Insumos (navajas, productos)", amount: 700 }, { label: "Lavandería de toallas", amount: 220 } ],
    salaries: { e1: 3000, e2: 2500, e3: 2500 },
  },
};
