# Frontend

Cómo se construye la interfaz de este proyecto.

## Componentes

<!-- Dónde viven los componentes compartidos y cuándo se crea uno nuevo. -->
- Componentes de React Native (`View`, `Text`). Las pantallas son rutas de Expo Router en `app/`; la lógica vive aparte, en `src/features/<funcionalidad>/`.
- Dónde van los componentes compartidos: por definir.

## Estado

<!-- Cómo se gestiona el estado local y el compartido, y cómo se piden los datos al servidor. -->
Por definir.

## Estados

- Toda pantalla que pide datos tiene estado de carga, de error y vacío.

## Rendimiento

<!-- Presupuesto de tamaño, carga diferida de rutas e imágenes. -->
-

## Compatibilidad

<!-- Navegadores y versiones que se soportan. -->
iOS y Android con Expo SDK 53 (React Native 0.79). Versiones mínimas de sistema: por definir.
