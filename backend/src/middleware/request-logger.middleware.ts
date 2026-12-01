import { type NextFunction, type Request, type Response } from "express";

export function RequestLoggerMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const startedAt = Date.now();

  response.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    console.info(
      `${request.method} ${request.originalUrl} ${String(response.statusCode)} ${String(durationMs)}ms`,
    );
  });

  next();
}
