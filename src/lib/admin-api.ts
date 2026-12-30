import { NextResponse } from "next/server";
import { getApiUser, type SessionUser } from "@/lib/session";

export async function requireAdminApi(): Promise<
  { user: SessionUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getApiUser();
  if (!user) {
    return { user: null, error: NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 }) };
  }
  if (user.role !== "ADMIN") {
    return { user: null, error: NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 }) };
  }
  return { user, error: null };
}

export function badRequest(error: string) {
  return NextResponse.json({ ok: false, error }, { status: 400 });
}

export function serverError(error: unknown) {
  console.error("[admin-api]", error);
  return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
}
