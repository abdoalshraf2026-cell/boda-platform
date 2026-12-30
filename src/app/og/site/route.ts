import { getSiteContent } from "@/lib/site-content";
import { imageResponse, socialCard } from "@/lib/og-image";

export const revalidate = 86400;

export async function GET() {
  const content = await getSiteContent();
  return imageResponse(await socialCard(content.coursesImageKey));
}
