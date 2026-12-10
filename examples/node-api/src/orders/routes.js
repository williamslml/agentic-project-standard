import { Router } from "express";

export const orders = Router();
export const docs = { "/": { get: "Lista los pedidos" } };

orders.get("/", (req, res) => res.json([]));
