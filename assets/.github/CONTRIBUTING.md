# Cómo contribuir

## Preparar el entorno

```bash
{{INSTALL_COMMAND}}
```

## Proponer un cambio

1. Crea una rama `tipo/efecto-corto` desde `{{DEFAULT_BRANCH}}`, por ejemplo `fix/total-negativo`.
2. Haz el cambio con su prueba y comprueba que pasan todas: `{{TEST_COMMAND}}`.
3. Escribe los commits con Conventional Commits: `tipo(ámbito): efecto`, sin punto final y sin firmas de asistentes de IA.
4. Abre una solicitud de cambios hacia `{{DEFAULT_BRANCH}}` y completa la plantilla.
5. Con la CI en verde y una revisión aprobada, se fusiona con squash.

## Reportar un problema

Abre un issue con la plantilla correspondiente. Para un problema de seguridad, sigue [SECURITY.md](SECURITY.md).
