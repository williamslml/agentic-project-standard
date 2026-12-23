// El historial de los evals por versión. Uso: node --test tests/scripts

const { test } = require("node:test");
const assert = require("node:assert");
const { row, record } = require("../evals-history");

const result = (extra = {}) => ({
  startedAt: "2026-12-21T10:00:00Z",
  costUsd: 1.684,
  partial: false,
  aggregates: { casesTotal: 2, casesPassed: 1, overallScore: 0.875 },
  cases: [
    { name: "a", aggregates: { score: 1, passRate: 1 } },
    { name: "b", aggregates: { score: 0.75, passRate: 0 } },
  ],
  ...extra,
});
const EMPTY = "# Evals\n\n| Versión | Fecha | Casos | Nota | Coste | Fallan |\n|---|---|---|---|---|---|\n";

test("evals: la fila de una ejecución dice versión, fecha, casos, nota, coste y cuáles fallan", () => {
  assert.equal(row(result(), "0.1.9"), "| 0.1.9 | 2026-12-21 | 1 de 2 | 0,88 | 1,68 USD | b |");
  const all = result({ aggregates: { casesTotal: 2, casesPassed: 2, overallScore: 1 }, cases: [{ name: "a", aggregates: { passRate: 1 } }] });
  assert.match(row(all, "0.1.9"), /\| 2 de 2 \| 1,00 \| .* \| ninguno \|$/);
});

test("evals: una versión tiene una sola fila, la de su última ejecución, y la más nueva va arriba", () => {
  const first = record(EMPTY, row(result(), "0.1.8"));
  const second = record(first, row(result(), "0.1.9"));
  assert.deepEqual(
    [...second.matchAll(/^\| (0\.\d\.\d) /gm)].map((m) => m[1]),
    ["0.1.9", "0.1.8"],
  );
  const again = record(second, row(result({ costUsd: 2 }), "0.1.9"));
  assert.equal(again.match(/^\| 0\.1\.9 /gm).length, 1);
  assert.match(again, /\| 0\.1\.9 .*2,00 USD/);
});

test("evals: la fila va en la tabla del historial aunque haya otra tabla antes", () => {
  const readme = "# Evals\n\n| Caso | Comprueba |\n|---|---|\n| `a` | algo |\n\n## Historial\n\n| Versión | Fecha |\n|---|---|\n";
  assert.match(record(readme, row(result(), "0.1.9")), /## Historial\n\n\| Versión \| Fecha \|\n\|---\|---\|\n\| 0\.1\.9 /);
});

test("evals: una ejecución parcial o con menos casos de los que hay no se anota", () => {
  assert.throws(() => row(result({ partial: true }), "0.1.9"), /parcial/);
  assert.throws(() => row(result(), "0.1.9", 8), /2 de los 8 casos/);
});
