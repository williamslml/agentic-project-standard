<div align="center">

# Agenda

**App móvil que muestra tu próximo evento.**

<p>
<img alt="Plataforma: Android | iOS" src="https://img.shields.io/badge/plataforma-Android%20%7C%20iOS-555555?style=for-the-badge">
<img alt="Expo SDK 53" src="https://img.shields.io/badge/Expo%20SDK-53-000020?style=for-the-badge">
<a href="https://github.com/williamslml/agentic-project-standard"><img alt="agentic-project-standard 0.2.0" src="https://img.shields.io/badge/agentic--project--standard-0.2.0-2563eb?style=for-the-badge"></a>
</p>

[Instalación](#instalación) · [Funcionamiento](#funcionamiento) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Node.js con npm; para compilar en Android, Android Studio, y en iOS, un Mac con Xcode.

```bash
git clone <url-del-repositorio> agenda-movil
cd agenda-movil
npm install
npm start
```

`npm run android` y `npm run ios` compilan y abren la app en un emulador o dispositivo.

## Funcionamiento

Abres la app y la pantalla de inicio muestra el título de tu próximo evento futuro. Por ahora la lista de eventos está vacía, así que verás «Próximo: nada».

| Parte | Contenido |
|---|---|
| `app/index.tsx` | Pantalla de inicio: muestra el próximo evento |
| `src/features/events/` | Eventos: `nextEvent` elige el evento futuro más cercano |

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `app/` | Pantallas, una por ruta de Expo Router |
| `src/features/` | Lógica por funcionalidad, con sus pruebas al lado |
| `docs/` | Arquitectura, glosario, decisiones, lecciones y guías |

Pruebas:

```bash
npm test  # pruebas unitarias con Jest
```

**Licencia:** por definir.
