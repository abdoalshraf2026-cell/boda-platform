import { NextResponse } from "next/server";
import { requireAdminApi, serverError } from "@/lib/admin-api";
import { getSiteIdentity, updateSiteIdentity, type SiteIdentity } from "@/lib/site-identity";

export async function GET() {
  const { error } = await requireAdminApi();
  if (error) return error;
  try {
    return NextResponse.json({ ok: true, identity: await getSiteIdentity() });
  } catch (err) {
    return serverError(err);
  }
}

export async function PATCH(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;
  try {
    const body = await request.json();
    const patch: Partial<SiteIdentity> = {};
    for (const key of ["logoKey", "colorPrimary", "colorAccent", "colorBackground"] as const) {
      if (body[key] !== undefined) patch[key] = String(body[key]);
    }
    const identity = await updateSiteIdentity(patch);
    return NextResponse.json({ ok: true, identity });
  } catch (err) {
    return serverError(err);
  }
}
