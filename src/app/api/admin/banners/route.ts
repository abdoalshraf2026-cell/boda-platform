import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { clampText } from "@/lib/utils";
import { BANNER_PLACEMENTS } from "@/lib/site-identity";

const PLACEMENTS = BANNER_PLACEMENTS.map((item) => item.key) as readonly string[];

export async function GET() {
  const { error } = await requireAdminApi();
  if (error) return error;
  try {
    const banners = await prisma.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });
    return NextResponse.json({ ok: true, banners });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;
  try {
    const body = await request.json();
    const titleAr = clampText(body.titleAr ?? "", 160);
    const titleEn = clampText(body.titleEn ?? "", 160);
    const imageKey = clampText(body.imageKey ?? "", 300);
    if (!titleAr && !titleEn && !imageKey) return badRequest("empty_banner");
    const placement = PLACEMENTS.includes(String(body.placement)) ? String(body.placement) : "home";
    const href = clampText(body.href ?? "", 400);
    const count = await prisma.banner.count({ where: { placement } });
    const banner = await prisma.banner.create({
      data: { titleAr, titleEn, imageKey, href, placement, active: body.active === undefined ? true : Boolean(body.active), sortOrder: count },
    });
    return NextResponse.json({ ok: true, banner });
  } catch (err) {
    return serverError(err);
  }
}
