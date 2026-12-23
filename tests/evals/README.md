# Evals

Casos que ejecutan el asistente con el plugin y comprueban lo que hace. Cuestan dinero y necesitan una cuenta, así que se ejecutan a mano una vez por versión.

```bash
claude plugin eval . --ablation none --runs 1 --trust-plugin --allow-tools Read Glob Grep
node tests/evals-history.js
```

El segundo comando anota el resultado de la última ejecución completa. Los informes quedan en `results/`, que Git no sube.

## Historial

| Versión | Fecha | Casos | Nota | Coste | Fallan |
|---|---|---|---|---|---|
| 0.1.10 | 2026-12-23 | 8 de 8 | 1,00 | 1,66 USD | ninguno |
