import test from "node:test";
import assert from "node:assert";
import { orders } from "../../src/orders/routes.js";

test("expone el listado de pedidos", () => {
  assert.ok(orders.stack.some((layer) => layer.route?.path === "/"));
});
