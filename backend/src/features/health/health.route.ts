import { Router } from "express";
import { HealthHandler } from "./health.handler.js";

export const healthRouter = Router();

healthRouter.get("/", HealthHandler);
