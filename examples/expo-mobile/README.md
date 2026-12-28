<div align="center">

# Agenda

**App móvil que muestra tu próximo evento.**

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

Para hacerlo paso a paso, sigue la [guía de uso](docs/user-guide.md).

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
