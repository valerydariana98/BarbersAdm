# Prototipo · App de reservas para barberías

Prototipo de alta fidelidad, mobile first, en HTML + CSS + JS puro (sin dependencias ni build).

## Qué incluye
- **Inicio**: ingreso como cliente, empleado o administrador.
- **Cliente** (`#/cliente`): portada del negocio (foto, nombre, descripción, ubicación y teléfono) → **Reservar servicio** → catálogo en tarjetas con foto (filtros fijos al bajar) → profesional y horario (los servicios se acomodan en los tiempos de espera de otros, si hay tiempo) → datos → resumen y mensaje de WhatsApp.
- **Empleado** (`#/login/empleado` → `#/empleado/mes`): ingreso simulado con correo o teléfono (cuentas de prueba del equipo); calendario del mes con citas y espacios libres, días especiales, citas de hoy y perfil editable (foto, nombre, descripción y horario semanal).
- **Administrador** (`#/login` → `#/admin/inicio`): inicio con métricas y clientes por volver, agenda con el mismo calendario del empleado (filtro Todos o por empleado, cierres del negocio por feriado, horarios y días libres de cada uno), catálogo de servicios (fases trabajo/espera, incompatibles y recursos limitados que usa), equipo editable (datos, acceso con teléfono y correo, horario y servicios), perfil del negocio (horario de atención y recursos limitados: sillas, camillas…) y, en Más, reportes, finanzas y suscripción.

## Cómo modificarlo rápido
| Quiero cambiar…            | Archivo        |
|----------------------------|----------------|
| Colores, tipografías, bordes | `styles.css` (variables en `[data-theme="barber"]`) |
| Servicios (fases trabajo/espera, no compatibles), precios, equipo (foto, descripción), nombre del negocio | `data.js`, o desde el panel (Catálogo y Equipo). Lo editado en el panel se guarda en ese navegador; Perfil → *Restablecer datos de ejemplo* lo borra. |
| Fotos de portada y servicios | `data.js` (`cover`, `img`, `logo`) o súbelas desde el panel: Perfil (portada y logo) y Catálogo (tocar un servicio). Las subidas se guardan solo en ese navegador. |
| Pantallas y comportamiento | `app.js` (una función por pantalla: `vLanding`, `cStep1`…, `vEmpleado`, `aInicio`…) |


## Verlo en local
Abre `index.html` en el navegador (doble clic) o sirve la carpeta:
```bash
python serve.py    # sin caché: cada recarga muestra los últimos cambios
# o: npx serve .  /  python -m http.server 8080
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
