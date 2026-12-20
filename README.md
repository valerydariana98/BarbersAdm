# Prototipo · App de reservas para barberías y salones

Prototipo de alta fidelidad, mobile first, en HTML + CSS + JS puro (sin dependencias ni build).

## Qué incluye
- **Inicio**: selector de tema (Barbería / Salón) e ingreso como cliente, empleado o administrador.
- **Cliente** (`#/cliente/1`): catálogo → profesional y horario (los servicios se acomodan en los tiempos de espera de otros, si hay tiempo) → datos → resumen y mensaje de WhatsApp.
- **Empleado** (`#/empleado`): calendario del mes, citas de hoy y perfil (solo lectura).
- **Administrador** (`#/login` → `#/admin/inicio`): inicio con métricas y clientes por volver, agenda general con camas/recursos, catálogo de servicios (fases trabajo/espera), equipo con habilidades y enlace personal, perfil del negocio y, en Más, reportes, finanzas y suscripción.

## Cómo modificarlo rápido
| Quiero cambiar…            | Archivo        |
|----------------------------|----------------|
| Colores, tipografías, bordes | `styles.css` (bloques `[data-theme="barber"]` y `[data-theme="salon"]`) |
| Servicios, precios, equipo, nombre del negocio | `data.js` |
| Pantallas y comportamiento | `app.js` (una función por pantalla: `vLanding`, `cStep1`…, `vEmpleado`, `aInicio`…) |

Tema directo por URL: `index.html?tema=salon` o `index.html?tema=barber`.

## Verlo en local
Abre `index.html` en el navegador (doble clic) o sirve la carpeta:
```bash
npx serve .        # o: python3 -m http.server 8080
```

## Subir a GitHub y deployar
```bash
git init
git add .
git commit -m "Prototipo de reservas"
git branch -M main
git remote add origin https://github.com/<tu-usuario>/<tu-repo>.git
git push -u origin main
```
Luego en GitHub: **Settings → Pages → Source: GitHub Actions**. El workflow `.github/workflows/pages.yml` publica en cada push a `main` y te da la URL `https://<tu-usuario>.github.io/<tu-repo>/`.

Alternativas sin configurar nada: arrastra la carpeta a **Netlify Drop** (app.netlify.com/drop) o importa el repo en **Vercel** (framework: *Other*, sin comando de build).
