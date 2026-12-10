<div align="center">

# Agenda

**App móvil con Expo que muestra el próximo evento de tu agenda.**

<p>
<img alt="Expo 53" src="https://img.shields.io/badge/Expo-53-000020?style=for-the-badge&logo=expo&logoColor=white">
<img alt="React Native 0.79" src="https://img.shields.io/badge/React_Native-0.79-61DAFB?style=for-the-badge&logo=react&logoColor=black">
<img alt="iOS y Android" src="https://img.shields.io/badge/plataforma-iOS_%7C_Android-lightgrey?style=for-the-badge">
</p>

[Instalación](#instalación) · [Uso](#uso) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Node.js y npm, y para abrir la app Expo Go en tu móvil o un emulador de Android o iOS.

```bash
git clone <url-del-repositorio>
cd agenda-movil
npm install
npm run dev
```

## Uso

Al abrir la app, la pantalla de inicio muestra el título del próximo evento futuro, o "nada" si no hay ninguno. Por ahora la lista de eventos está vacía: la fuente de datos está por definir.

| Parte | Contenido |
|---|---|
| Inicio (`app/index.tsx`) | Pantalla que muestra el próximo evento |
| Eventos (`src/features/events/`) | Elige el evento futuro más cercano de una lista |
| `npm run android` / `npm run ios` | Compila y abre la app nativa en Android o iOS |

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `app/` | Pantallas y rutas de Expo Router |
| `src/features/` | Lógica de cada funcionalidad, con sus pruebas al lado |
| `docs/` | Arquitectura, glosario, decisiones, lecciones y guías |

Pruebas:

```bash
npm test  # pruebas unitarias con Jest (jest-expo)
```

**Licencia:** por definir.
