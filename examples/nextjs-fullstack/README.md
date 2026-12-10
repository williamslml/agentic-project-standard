<div align="center">

# reservas

**Aplicación Next.js para registrar reservas y verlas en una lista ordenada por fecha.**

<p>
<img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs">
<img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black">
<img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Prisma_6-4169E1?style=for-the-badge&logo=postgresql&logoColor=white">
</p>

[Instalación](#instalación) · [Uso](#uso) · [Seguridad](#seguridad) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Node.js (versión por definir), npm y una base de datos PostgreSQL accesible.

```bash
# Clona el repositorio (URL por definir) y entra en su carpeta
npm install
cp .env.example .env   # y completa DATABASE_URL
# Crear las tablas en la base de datos: por definir (el proyecto aún no tiene migraciones)
npm run dev
```

Completa `.env` a partir de [.env.example](.env.example).

## Uso

Abre `http://localhost:3000` y ves la lista de reservas, ordenadas por fecha. Para crear una, envía un `POST` a `/api/bookings` con `guest` y `date`; la respuesta devuelve la reserva creada.

| Parte | Contenido |
|---|---|
| `/` | Lista de reservas, con el nombre de cada huésped |
| `GET /api/bookings` | Todas las reservas, ordenadas por fecha |
| `POST /api/bookings` | Crea una reserva; `guest` y `date` son obligatorios (si faltan, responde 400) |
| `src/features/bookings/` | Lógica y acceso a datos de las reservas |

## Seguridad

La conexión a la base de datos se lee de la variable `DATABASE_URL` y nunca entra en el repositorio.

| Dato | Lugar |
|---|---|
| Credenciales de la base de datos (`DATABASE_URL`) | `.env` en local, nunca en el repositorio |
| Nombres de huéspedes y fechas de reserva | PostgreSQL, tabla `Booking` |

La aplicación no tiene autenticación: quien llegue a la API puede listar y crear reservas. Los detalles están en [security.md](docs/guidelines/security.md).

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `src/app/` | Páginas y rutas de la API, con el enrutado de Next.js |
| `src/features/` | Una carpeta por funcionalidad, con su lógica, datos y pruebas |
| `prisma/` | Esquema de la base de datos |
| `docs/` | Arquitectura, guías, decisiones y procedimientos |

Pruebas:

```bash
npm test  # pruebas unitarias con Vitest
```

**Licencia:** por definir.
