import { NextResponse } from "next/server";
import { ZodError } from "zod";

/** An error whose message is safe to show to the user. */
export class AppError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const notFound = (what: string) => new AppError(404, "not_found", `${what} not found.`);

export function errorResponse(e: unknown): NextResponse {
  if (e instanceof AppError) return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
  if (e instanceof ZodError) {
    return NextResponse.json({ error: { code: "validation_error", message: e.issues[0]?.message ?? "Invalid request." } }, { status: 422 });
  }
  console.error("unexpected error", e); // details stay in the server log
  return NextResponse.json({ error: { code: "internal_error", message: "Something went wrong on the server. Please try again." } }, { status: 500 });
}

/** Wrap a route handler so every thrown error becomes a JSON error response. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      return errorResponse(e);
    }
  };
}
