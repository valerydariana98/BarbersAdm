/* ==========================================================
   DATOS DEL PROTOTIPO
   Todo lo que se ve en pantalla sale de aquí. Cambia nombres,
   precios, servicios o equipo y recarga la página.
   ----------------------------------------------------------
   Campos de un servicio:
     active   min de trabajo al inicio (la profesional está ocupada)
     wait     min de espera / tiempo muerto (la profesional queda libre)
     after    min de trabajo al final
     parallel true = se puede hacer al mismo tiempo que otros
     beds     cupo máximo simultáneo por recurso (camas, sillones)
     returnDays  días tras los que la clienta debería volver
   ========================================================== */

const DATA = {
  barber: {
    business: "Barbería El Filo",
    tagline: "Cortes clásicos, fades y barba",
    address: "Av. América #123, Cochabamba",
    phone: "59170000000",
    mark: "EF",
    services: [
      { id: "corte", name: "Corte clásico", cat: "Cabello", price: 40, active: 30, wait: 0, after: 0, icon: "✂️" },
      { id: "fade", name: "Fade / degradado", cat: "Cabello", price: 50, active: 40, wait: 0, after: 0, icon: "💈" },
      { id: "barba", name: "Perfilado de barba", cat: "Barba", price: 30, active: 20, wait: 0, after: 0, icon: "🧔" },
      { id: "toalla", name: "Afeitado toalla caliente", cat: "Barba", price: 45, active: 30, wait: 0, after: 0, icon: "🔥" },
      { id: "cejas", name: "Cejas con navaja", cat: "Extras", price: 15, active: 10, wait: 0, after: 0, icon: "🪒" },
      { id: "tinte", name: "Tinte / cubrecanas", cat: "Color", price: 80, active: 20, wait: 30, after: 10, parallel: true, icon: "🎨" },
      { id: "mascarilla", name: "Mascarilla negra", cat: "Extras", price: 25, active: 5, wait: 15, after: 5, parallel: true, icon: "🖤" },
    ],
    team: [
      { id: "e1", name: "Carlos Rojas", role: "Barbero senior", color: "#d7263d", skills: ["corte", "fade", "barba", "toalla", "tinte"] },
      { id: "e2", name: "Diego Vargas", role: "Barbero", color: "#1f5fbf", skills: ["corte", "fade", "cejas", "mascarilla"] },
      { id: "e3", name: "Mateo Quispe", role: "Barbero", color: "#e9e9e9", skills: ["corte", "barba", "cejas", "mascarilla", "tinte"] },
    ],
    clients: ["Juan P.", "Luis M.", "Andrés C.", "Miguel T.", "Jorge R.", "Pablo S.", "Bruno A."],
    returning: [
      { name: "Luis Mendoza", service: "Fade / degradado", days: 21, phone: "59171111111" },
      { name: "Andrés Claros", service: "Tinte / cubrecanas", days: 30, phone: "59172222222" },
    ],
    expenses: [ { label: "Alquiler", amount: 2500 }, { label: "Sueldos", amount: 6000 }, { label: "Luz y agua", amount: 380 }, { label: "Insumos", amount: 700 } ],
  },

  salon: {
    business: "Salón Rosa Pastel",
    tagline: "Uñas, pestañas, cabello y spa",
    address: "Calle España #456, Cochabamba",
    phone: "59170000001",
    mark: "RP",
    services: [
      { id: "corte", name: "Corte de dama", cat: "Cabello", price: 60, active: 45, wait: 0, after: 0, parallel: true, icon: "✂️" },
      { id: "pedi", name: "Pedicure spa", cat: "Uñas", price: 70, active: 60, wait: 0, after: 0, parallel: true, beds: 2, icon: "🦶" },
      { id: "mani", name: "Manicure semipermanente", cat: "Uñas", price: 80, active: 50, wait: 0, after: 0, icon: "💅" },
      { id: "acril", name: "Uñas acrílicas", cat: "Uñas", price: 150, active: 90, wait: 0, after: 0, returnDays: 30, icon: "💎" },
      { id: "lifting", name: "Lifting de cejas", cat: "Cejas y pestañas", price: 120, active: 15, wait: 180, after: 15, parallel: true, icon: "✨" },
      { id: "pestanas", name: "Extensión de pestañas", cat: "Cejas y pestañas", price: 180, active: 120, wait: 0, after: 0, beds: 2, returnDays: 21, icon: "👁️" },
      { id: "tinte", name: "Tinte completo", cat: "Cabello", price: 200, active: 30, wait: 40, after: 20, parallel: true, icon: "🎨" },
      { id: "facial", name: "Limpieza facial", cat: "Spa", price: 110, active: 60, wait: 0, after: 0, beds: 2, icon: "🌿" },
    ],
    team: [
      { id: "e1", name: "Ana Fernández", role: "Estilista", color: "#f2a7bb", skills: ["corte", "tinte", "lifting", "facial"] },
      { id: "e2", name: "Lucía Torrez", role: "Manicurista", color: "#a8c8a6", skills: ["pedi", "mani", "acril"] },
      { id: "e3", name: "Valeria Soto", role: "Lashista", color: "#f6d6a8", skills: ["lifting", "pestanas", "mani", "facial"] },
      { id: "e4", name: "Camila Ríos", role: "Estilista y uñas", color: "#c9b6e4", skills: ["corte", "pedi", "mani", "tinte"] },
    ],
    clients: ["María L.", "Sofía R.", "Daniela P.", "Paola M.", "Carla V.", "Andrea S.", "Gabriela T."],
    returning: [
      { name: "Daniela Pérez", service: "Uñas acrílicas", days: 30, phone: "59173333333" },
      { name: "Carla Vega", service: "Extensión de pestañas", days: 23, phone: "59174444444" },
      { name: "Paola Méndez", service: "Uñas acrílicas", days: 34, phone: "59175555555" },
    ],
    expenses: [ { label: "Alquiler", amount: 3200 }, { label: "Sueldos", amount: 9500 }, { label: "Luz y agua", amount: 520 }, { label: "Insumos", amount: 1800 } ],
  },
};
