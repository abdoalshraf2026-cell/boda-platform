import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card, EmptyState } from "@/components/ui";
import { StudentActions } from "@/components/admin/student-actions";
import { ResetLinkButton } from "@/components/admin/reset-link";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin("/admin/students");
  const params = await searchParams;
  const locale = await getLocale();
  const q = params.q?.trim() ?? "";

  const users = await prisma.user.findMany({
    where: q
      ? {
          OR: [{ name: { contains: q } }, { email: { contains: q } }],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { enrollments: true, progress: true } },
    },
    take: 200,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "الطلاب", "Students")}</h2>
          <p className="text-xs text-silver/50">
            {users.length} {pick(locale, "حساب", "accounts")}
          </p>
        </div>
        <form method="get" className="flex w-full gap-2 sm:w-auto">
          <input
            name="q"
            defaultValue={q}
            className="input sm:w-64"
            placeholder={pick(locale, "بحث بالاسم أو البريد", "Search name or email")}
          />
          <button type="submit" className="btn-ghost btn-sm shrink-0">
            {pick(locale, "بحث", "Search")}
          </button>
        </form>
      </div>

      {users.length === 0 ? (
        <EmptyState
          title={pick(locale, "لا نتائج", "No results")}
          text={pick(locale, "لم يتم العثور على حسابات مطابقة.", "No matching accounts found.")}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[1.6fr_0.7fr_0.7fr_0.6fr_1.1fr] gap-3 border-b border-white/5 bg-white/[0.02] px-4 py-2.5 text-[11px] font-bold text-silver/45 md:grid">
            <span>{pick(locale, "الحساب", "Account")}</span>
            <span>{pick(locale, "الدور", "Role")}</span>
            <span>{pick(locale, "الحالة", "Status")}</span>
            <span>{pick(locale, "الكورسات", "Courses")}</span>
            <span>{pick(locale, "إجراءات", "Actions")}</span>
          </div>
          <div className="divide-y divide-white/5">
            {users.map((user) => (
              <div
                key={user.id}
                className="grid gap-2 px-4 py-3 text-sm md:grid-cols-[1.6fr_0.7fr_0.7fr_0.6fr_1.1fr] md:items-center md:gap-3"
              >
                <div className="min-w-0">
                  <Link href={`/admin/students/${user.id}`} className="truncate text-white hover:text-sky">
                    {user.name}
                  </Link>
                  <p className="truncate text-[11px] text-silver/45" dir="ltr">
                    {user.email}
                  </p>
                  <p className="mt-0.5 text-[10px] text-silver/30">
                    {pick(locale, "انضم", "Joined")} {formatDate(user.createdAt, locale)}
                  </p>
                </div>
                <div>
                  {user.role === "ADMIN" ? (
                    <Badge tone="blue">{pick(locale, "مسؤول", "Admin")}</Badge>
                  ) : (
                    <Badge>{pick(locale, "طالب", "Student")}</Badge>
                  )}
                </div>
                <div>
                  {user.status === "ACTIVE" ? (
                    <Badge tone="green">{pick(locale, "نشط", "Active")}</Badge>
                  ) : (
                    <Badge tone="red">{pick(locale, "موقوف", "Disabled")}</Badge>
                  )}
                </div>
                <div className="text-xs text-silver/60">
                  {user._count.enrollments} / {user._count.progress}
                </div>
                <div className="space-y-1.5">
                  <StudentActions
                    userId={user.id}
                    role={user.role}
                    status={user.status}
                    isSelf={false}
                    locale={locale}
                  />
                  <ResetLinkButton userId={user.id} locale={locale} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
