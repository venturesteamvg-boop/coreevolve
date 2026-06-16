import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { enforceRateLimit, RateLimitError } from "@/lib/api/rate-limit";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ data, error: null }, { status });
}

export function jsonError(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ data: null, error: { code, message, details } }, { status });
}

export function withApiHandler<TArgs extends unknown[]>(
  handler: (...args: TArgs) => Promise<Response>,
) {
  return async (...args: TArgs) => {
    try {
      const request = args[0];
      if (request instanceof Request && request.method !== "GET") {
        enforceRateLimit(request);
      }

      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) {
        return jsonError(error.status, error.code, error.message);
      }

      if (error instanceof RateLimitError) {
        return jsonError(429, "RATE_LIMITED", error.message);
      }

      if (error instanceof ZodError) {
        return jsonError(400, "VALIDATION_ERROR", "Invalid request payload.", error.flatten());
      }

      if (
        error instanceof Error &&
        error.message.startsWith("Missing Supabase environment variables")
      ) {
        return jsonError(500, "CONFIGURATION_ERROR", error.message);
      }

      console.error(error);
      return jsonError(500, "INTERNAL_SERVER_ERROR", "Something went wrong.");
    }
  };
}
