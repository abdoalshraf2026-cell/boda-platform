import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { Card } from "@/components/ui";
import { MediaLibrary } from "@/components/admin/media-library";

export default async function AdminMediaPage() {
  await requireAdmin("/admin/media");
  const locale = await getLocale();

  const items = await prisma.media.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, name: true, folder: true, mimeType: true, sizeBytes: true, url: true, createdAt: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg">{pick(locale, "مكتبة الوسائط", "Media library")}</h2>
        <p className="mt-1 max-w-2xl text-xs leading-6 text-silver/50">
          {pick(
            locale,
            "ارفع صورة من الموبايل أو الكمبيوتر، وشوفها قبل ما تستخدمها، وامسح اللي مش محتاجه. كل صورة ليها مسار تنسخه وتحطه في أي كورس أو صفحة.",
            "Upload an image from your phone or computer, preview it, and delete what you do not need. Every image has a path you can copy into any course or page."
          )}
        </p>
      </div>

      <Card className="p-5">
        <MediaLibrary
          locale={locale}
          initialItems={items.map((item) => ({
            id: item.id,
            name: item.name,
            folder: item.folder,
            mimeType: item.mimeType,
            sizeBytes: item.sizeBytes,
            url: item.url ?? `/api/media-file/${item.id}`,
            createdAt: item.createdAt.toISOString(),
          }))}
        />
      </Card>
    </div>
  );
}
