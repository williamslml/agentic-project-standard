// Un archivo lento se reparte entre varios procesos, que node:test corre a la vez. Cada uno declara una prueba de cada
// `parts`: el archivo, la primera parte; `<nombre>.2.test.js` y siguientes, las demás. Para correrlo entero:
// node --test "tests/scripts/<nombre>*.test.js"
const assert = require("node:assert");
const fs = require("node:fs");

module.exports = (file, parts) => {
  const part = globalThis.apsPart || 1;
  // Si falta una parte, sus pruebas dejarían de correr sin que nada falle.
  for (let n = 2; n <= parts; n++) {
    const other = file.replace(/\.test\.js$/, `.${n}.test.js`);
    assert.ok(fs.existsSync(other), `falta ${other}`);
  }
  let index = 0;
  // Si a esta parte le toca la siguiente prueba. La declara el propio archivo, para que el informe lo nombre a él.
  return () => index++ % parts === part - 1;
};
