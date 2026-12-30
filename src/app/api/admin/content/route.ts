import { NextResponse } from "next/server";
import { requireAdminApi, serverError } from "@/lib/admin-api";
import { updateSiteContent, type SiteContent } from "@/lib/site-content";
import { clampText } from "@/lib/utils";

const FIELDS: Array<keyof SiteContent> = [
  "heroTitleAr",
  "heroTitleEn",
  "heroTextAr",
  "heroTextEn",
  "primaryCtaAr",
  "primaryCtaEn",
  "secondaryCtaAr",
  "secondaryCtaEn",
  "heroImageKey",
  "heroImageAltAr",
  "heroImageAltEn",
  "loginImageKey",
  "coursesImageKey",
  "projectsImageKey",
  "dashboardImageKey",
  "sectionOrder",
  "hiddenSections",
];

export async function PATCH(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const patch: Partial<SiteContent> = {};
    for (const field of FIELDS) {
      if (body[field] !== undefined) patch[field] = clampText(body[field], field.includes("Key") ? 300 : 600);
    }
    const content = await updateSiteContent(patch);
    return NextResponse.json({ ok: true, content });
  } catch (err) {
    return serverError(err);
  }
}
