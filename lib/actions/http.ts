import "server-only";
import { NextResponse } from "next/server";
import { AuthError } from "@/lib/auth/user";
import { ActionError } from "./registry";

export function errorResponse(error: unknown) {
  if (error instanceof ActionError) {
    return NextResponse.json({ error: error.message, code: error.code, data: error.data }, { status: error.status });
  }
  if (error instanceof AuthError) return NextResponse.json({ error: error.message }, { status: 401 });
  console.error(error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
