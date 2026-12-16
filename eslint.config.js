// Revisa los filtros y sus pruebas (docs/adr/0009). Las copias de herramientas de terceros no se revisan.
const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  { ignores: ["examples/**", ".claude/**", ".agents/**", "assets/**"] },
  js.configs.recommended,
  { files: ["**/*.js"], languageOptions: { sourceType: "commonjs", globals: globals.node } },
];
