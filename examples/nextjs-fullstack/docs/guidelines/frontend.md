# Frontend

Cómo se construye la interfaz de este proyecto.

## Componentes

<!-- Dónde viven los componentes compartidos y cuándo se crea uno nuevo. -->
Las páginas son componentes de servidor de Next.js (App Router) en `src/app/`. Componentes compartidos: por definir.

## Estado

<!-- Cómo se gestiona el estado local y el compartido, y cómo se piden los datos al servidor. -->
Los datos se piden en el servidor: la página llama a la función de su funcionalidad (`listBookings` de `src/features/bookings/`). Estado en el navegador: por definir.

## Estados

- Toda pantalla que pide datos tiene estado de carga, de error y vacío.

## Rendimiento

<!-- Presupuesto de tamaño, carga diferida de rutas e imágenes. -->
-

## Compatibilidad

<!-- Navegadores y versiones que se soportan. -->
Por definir.
