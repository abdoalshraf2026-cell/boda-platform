import { notFound } from "next/navigation";
import { getCourseBySlug } from "@/lib/courses";
import { getPathBySlug } from "@/lib/paths";
import { imageResponse, socialCard } from "@/lib/og-image";

export const revalidate = 86400;

export async function GET(_request: Request, ctx: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await ctx.params;
  if (kind === "course") {
    const course = await getCourseBySlug(slug);
    if (!course) notFound();
    return imageResponse(await socialCard(course.coverKey));
  }
  if (kind === "path") {
    const path = await getPathBySlug(slug);
    if (!path) notFound();
    return imageResponse(await socialCard(path.coverKey));
  }
  notFound();
}
