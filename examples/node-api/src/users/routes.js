import { Router } from "express";

export const users = Router();
export const docs = { "/": { get: "Lista los usuarios" } };

users.get("/", (req, res) => res.json([]));
