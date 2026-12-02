import * as zod from "zod";

const DEFAULT_API_BASE_URL = "http://localhost:3000";
const REQUEST_TIMEOUT_MS = 12000;

const apiEnvelopeSchema = zod.object({
  message: zod.string(),
  data: zod.unknown().nullable(),
  errors: zod.unknown().nullable(),
});

const errorCodeObjectSchema = zod.object({
  code: zod.string().optional(),
});

const validationIssueSchema = zod.object({
  field: zod.string(),
  message: zod.string(),
});

export interface ApiFieldError {
  readonly field: string;
  readonly message: string;
}

export class ApiRequestError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly fieldErrors: readonly ApiFieldError[];

  public constructor(
    message: string,
    statusCode: number,
    code: string,
    fieldErrors: readonly ApiFieldError[] = [],
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function GetApiBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  const baseUrl = configuredUrl && configuredUrl.length > 0 ? configuredUrl : DEFAULT_API_BASE_URL;
  return baseUrl.replace(/\/+$/, "");
}

function ParseErrorMetadata(errorsPayload: unknown): {
  readonly code: string;
  readonly fieldErrors: readonly ApiFieldError[];
} {
  const fieldArrayResult = zod.array(validationIssueSchema).safeParse(errorsPayload);
  if (fieldArrayResult.success) {
    return {
      code: "VALIDATION_ERROR",
      fieldErrors: fieldArrayResult.data,
    };
  }

  const codeResult = errorCodeObjectSchema.safeParse(errorsPayload);
  if (codeResult.success && codeResult.data.code) {
    return {
      code: codeResult.data.code,
      fieldErrors: [],
    };
  }

  return {
    code: "REQUEST_FAILED",
    fieldErrors: [],
  };
}

export interface JsonRequestOptions<ResponseDataType> {
  readonly path: string;
  readonly method: "GET" | "POST" | "PATCH" | "DELETE";
  readonly body?: Record<string, unknown>;
  readonly token?: string | null;
  readonly dataSchema: zod.ZodType<ResponseDataType>;
}

export async function SendJsonRequest<ResponseDataType>(
  options: JsonRequestOptions<ResponseDataType>,
): Promise<ResponseDataType> {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  try {
    const response = await fetch(`${GetApiBaseUrl()}${options.path}`, {
      method: options.method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const rawText = await response.text();
    let parsedJson: unknown = null;

    if (rawText.length > 0) {
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        throw new ApiRequestError(
          "Unexpected server response. Please try again.",
          response.status,
          "INVALID_RESPONSE",
        );
      }
    }

    const envelopeResult = apiEnvelopeSchema.safeParse(parsedJson);

    if (!response.ok) {
      if (envelopeResult.success) {
        const errorMetadata = ParseErrorMetadata(envelopeResult.data.errors);
        throw new ApiRequestError(
          envelopeResult.data.message,
          response.status,
          errorMetadata.code,
          errorMetadata.fieldErrors,
        );
      }

      throw new ApiRequestError(
        "Request failed. Please try again.",
        response.status,
        "HTTP_ERROR",
      );
    }

    if (!envelopeResult.success) {
      throw new ApiRequestError(
        "Unexpected server payload format.",
        response.status,
        "INVALID_ENVELOPE",
      );
    }

    const validatedData = options.dataSchema.safeParse(envelopeResult.data.data);
    if (!validatedData.success) {
      throw new ApiRequestError(
        "Server data did not match the expected contract.",
        response.status,
        "INVALID_CONTRACT",
      );
    }

    return validatedData.data;
  } catch (error: unknown) {
    if (error instanceof ApiRequestError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiRequestError(
        "Connection timed out. Check your internet and try again.",
        0,
        "NETWORK_TIMEOUT",
      );
    }

    throw new ApiRequestError(
      "Unable to reach CatatDuit server. Check your connection.",
      0,
      "NETWORK_ERROR",
    );
  } finally {
    clearTimeout(timeoutHandle);
  }
}
