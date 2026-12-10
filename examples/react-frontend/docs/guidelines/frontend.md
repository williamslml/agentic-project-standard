# Frontend

Cómo se construye la interfaz de este proyecto.

## Componentes

<!-- Dónde viven los componentes compartidos y cuándo se crea uno nuevo. -->
Componentes de función de React 19 dentro de su funcionalidad (`src/features/<funcionalidad>/`). Los compartidos, en `src/shared/ui/` cuando los usen dos o más funcionalidades.

## Estado

<!-- Cómo se gestiona el estado local y el compartido, y cómo se piden los datos al servidor. -->
Estado local con `useState`; los datos se piden con `fetch` desde un `api.js` por funcionalidad, llamado en `useEffect`. Estado compartido: por definir.

## Estados

- Toda pantalla que pide datos tiene estado de carga, de error y vacío.

## Rendimiento

<!-- Presupuesto de tamaño, carga diferida de rutas e imágenes. -->
-

## Compatibilidad

<!-- Navegadores y versiones que se soportan. -->
Por definir.
