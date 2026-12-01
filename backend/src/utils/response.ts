import { type Response } from "express";

export interface ApiResponse<DataType, ErrorType> {
  message: string;
  data: DataType | null;
  errors: ErrorType | null;
}

export function SendSuccess(
  response: Response,
  statusCode: number,
  message: string,
  data: unknown,
): void {
  const payload: ApiResponse<unknown, null> = {
    message,
    data,
    errors: null,
  };

  response.status(statusCode).json(payload);
}

export function SendError(
  response: Response,
  statusCode: number,
  message: string,
  errors: unknown,
): void {
  const payload: ApiResponse<null, unknown> = {
    message,
    data: null,
    errors,
  };

  response.status(statusCode).json(payload);
}
