import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi, serverError } from "@/lib/admin-api";

export async function PATCH(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const report = await prisma.report.update({ where: { id }, data: { status: "RESOLVED" } });
    return NextResponse.json({ ok: true, report: { id: report.id, status: report.status } });
  } catch (err) {
    return serverError(err);
  }
}
