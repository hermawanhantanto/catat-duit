import { type Request, type Response } from "express";
import { SendSuccess } from "../../utils/response.js";

export function HealthHandler(request: Request, response: Response): void {
  SendSuccess(response, 200, "Service is healthy", { status: "ok" });
}
