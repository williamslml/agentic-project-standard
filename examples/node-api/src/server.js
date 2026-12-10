import express from "express";
import { orders } from "./orders/routes.js";
import { users } from "./users/routes.js";

export const app = express();
app.use("/orders", orders);
app.use("/users", users);

if (process.argv[1] === new URL(import.meta.url).pathname) app.listen(process.env.PORT ?? 3000);
