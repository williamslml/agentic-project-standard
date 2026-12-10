// Escribe docs/api/openapi.json a partir de la documentación que declara cada módulo junto a sus rutas.
import { writeFileSync } from "node:fs";
import * as orders from "../src/orders/routes.js";
import * as users from "../src/users/routes.js";

const modules = { "/orders": orders.docs, "/users": users.docs };
const paths = {};
for (const [prefix, docs] of Object.entries(modules)) {
  for (const [route, methods] of Object.entries(docs)) {
    const path = route === "/" ? prefix : prefix + route;
    paths[path] = {};
    for (const [method, summary] of Object.entries(methods)) {
      paths[path][method] = {
        summary,
        responses: { 200: { description: summary, content: { "application/json": { example: [] } } } },
      };
    }
  }
}

const spec = { openapi: "3.1.0", info: { title: "tienda-api", version: "0.1.0" }, paths };
writeFileSync("docs/api/openapi.json", JSON.stringify(spec, null, 2) + "\n");
