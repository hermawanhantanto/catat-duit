import { type Request, type Response } from "express";
import { SendError } from "../utils/response.js";

export function NotFoundMiddleware(request: Request, response: Response): void {
  SendError(response, 404, `Route ${request.method} ${request.path} not found`, {
    code: "NOT_FOUND",
  });
}
