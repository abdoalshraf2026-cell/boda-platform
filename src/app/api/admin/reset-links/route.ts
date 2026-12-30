import { NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";

/** Admin-issued password reset link. No email provider is connected, so the admin hands the link over. */
export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const userId = String(body.userId ?? "");
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
    if (!user) return badRequest("not_found");

    const token = randomBytes(32).toString("base64url");
    await prisma.passwordResetToken.create({
      data: {
        tokenHash: createHash("sha256").update(token).digest("hex"),
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    return NextResponse.json({
      ok: true,
      url: `${baseUrl.replace(/\/$/, "")}/reset/${token}`,
      expiresInHours: 24,
    });
  } catch (err) {
    return serverError(err);
  }
}
