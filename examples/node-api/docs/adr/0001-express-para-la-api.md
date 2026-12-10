# 0001. Express para la API

| Status | Date |
|---|---|
| Accepted | 2026-12-09 |

## Contexto

La tienda necesita una API HTTP sencilla para pedidos y usuarios, mantenida por un equipo que ya trabaja con JavaScript.

## Decisión

Express, con una carpeta por recurso.

## Alternativas

- Fastify: más rápido, pero el equipo no lo conoce y el volumen no lo exige.
- NestJS: más estructura de la que necesita una API de dos recursos.

## Consecuencias

- Poca configuración y muchos ejemplos disponibles.
- El contrato OpenAPI no sale solo del framework: cada módulo declara su documentación junto a sus rutas y `npm run openapi` la reúne.
