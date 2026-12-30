#!/usr/bin/env node
// La orden con la que se pide fusionar varias solicitudes con una sola confirmación. No hace nada por sí misma: el filtro
// (pre-tool.js) comprueba la lista, la muestra en un diálogo y, con el sí, deja pasar sus merges uno por uno.

console.log(`Con la aprobación del diálogo, fusiona una por una y en este orden: ${process.argv.slice(2).join(", ")}.`);
