"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const dir = path.join(__dirname, "..", "..", ".github", "workflows");
const read = (name) => fs.readFileSync(path.join(dir, name), "utf8").replace(/\r\n/g, "\n");

test("macOS solo corre en main, para que las solicitudes no esperen su cola", () => {
  const os = read("ci.yml").match(/^\s+os: (.+)$/m)[1];
  const [push, pull] = os.split("||");
  assert.match(push, /github\.event_name == 'push' &&.*macos-latest/);
  assert.doesNotMatch(pull, /macos/);
  assert.match(pull, /ubuntu-latest.*windows-latest/);
});

test("cada versión publicada lleva su paquete con la atestación de procedencia", () => {
  const job = read("release-please.yml").split("\n  procedencia:\n")[1];
  assert.ok(job, "falta el trabajo procedencia");
  assert.match(job, /if: needs\.release-please\.outputs\.release_created == 'true'/);
  assert.match(job, /id-token: write/);
  assert.match(job, /attestations: write/);
  assert.match(job, /git archive [^\n]*"\$TAG"/);
  assert.match(job, /uses: actions\/attest@[0-9a-f]{40} /);
  assert.match(job, /gh release upload "\$TAG"/);
});

test("toda acción va fijada por su commit", () => {
  for (const name of fs.readdirSync(dir)) for (const [, uses] of read(name).matchAll(/^\s*(?:- )?uses: (\S+)/gm)) assert.match(uses, /@[0-9a-f]{40}$/, `${name}: ${uses}`);
});
