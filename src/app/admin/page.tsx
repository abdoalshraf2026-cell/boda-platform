import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Card, Stat, Badge } from "@/components/ui";
import { formatDate } from "@/lib/i18n";
import { DemoCleanup } from "@/components/admin/demo-cleanup";
import { mailerConfigured } from "@/lib/mailer";

export default async function AdminHomePage() {
  await requireAdmin();
  const locale = await getLocale();
  const mailReady = mailerConfigured();

  const [courses, published, lessons, students, enrollments, completedLessons, demoCount, recentUsers, pendingRequests] =
    await Promise.all([
      prisma.course.count(),
      prisma.course.count({ where: { isPublished: true } }),
      prisma.lesson.count(),
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.enrollment.count(),
      prisma.progress.count({ where: { completed: true } }),
      prisma.course.count({ where: { isDemo: true } }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
      }),
      prisma.accessRequest.count({ where: { status: "PENDING" } }),
    ]);

  return (
    <div className="space-y-6">
      {!mailReady ? (
        <Card className="border-sky/25 bg-sky/[0.05] p-4">
          <p className="text-sm font-semibold text-sky">{pick(locale, "ملاحظة إعداد (تظهر لك فقط)", "Setup note (admin only)")}</p>
          <p className="mt-1 text-xs leading-6 text-silver/60">
            {pick(
              locale,
              "إرسال البريد مش مظبط لسه على المنصة: مفيش مفتاح إرسال، فمفيش رسائل تأكيد بتتبعت. الزوار مش شايفين أي حاجة عن ده، وصفحات الموقع شغالة عادي.",
              "Email sending is not configured yet: there is no provider key, so no confirmation messages go out. Visitors see nothing about this and the site works normally."
            )}
          </p>
        </Card>
      ) : null}
      {pendingRequests > 0 ? (
        <Card className="border-amber-500/30 bg-amber-500/[0.06] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base text-amber-100">
                {pick(locale, `${pendingRequests} طالب مستني فتح كورس`, `${pendingRequests} student(s) waiting to be unlocked`)}
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-6 text-amber-100/70">
                {pick(
                  locale,
                  "دول طلاب قالوا إنهم حوّلوا فلوس كورس مدفوع. راجع التحويل وافتح الكورس بضغطة.",
                  "These students say they transferred the money for a paid course. Check the transfer and unlock with one tap."
                )}
              </p>
            </div>
            <Link href="/admin/requests" className="btn-primary btn-sm shrink-0">
              {pick(locale, "راجع الطلبات", "Review requests")}
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label={pick(locale, "الكورسات", "Courses")}
          value={`${courses}`}
          hint={`${published} ${pick(locale, "منشور", "published")}`}
        />
        <Stat label={pick(locale, "الدروس", "Lessons")} value={`${lessons}`} />
        <Stat label={pick(locale, "الطلاب", "Students")} value={`${students}`} />
        <Stat
          label={pick(locale, "دروس مكتملة", "Lessons completed")}
          value={`${completedLessons}`}
          hint={`${enrollments} ${pick(locale, "اشتراك", "enrolments")}`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base">{pick(locale, "أحدث الطلاب", "Newest students")}</h2>
            <Link href="/admin/students" className="text-xs font-semibold text-electric-400 hover:text-white">
              {pick(locale, "الكل", "All")}
            </Link>
          </div>
          {recentUsers.length ? (
            <ul className="divide-y divide-white/5">
              {recentUsers.map((user) => (
                <li key={user.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-white">{user.name}</p>
                    <p className="truncate text-[11px] text-silver/45" dir="ltr">
                      {user.email}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {user.role === "ADMIN" ? <Badge tone="blue">{pick(locale, "مسؤول", "Admin")}</Badge> : null}
                    {user.status === "DISABLED" ? (
                      <Badge tone="red">{pick(locale, "موقوف", "Disabled")}</Badge>
                    ) : null}
                    <span className="text-[10px] text-silver/35">{formatDate(user.createdAt, locale)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-silver/50">{pick(locale, "لا يوجد طلاب بعد.", "No students yet.")}</p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-base">{pick(locale, "خطوات سريعة", "Quick actions")}</h2>
          <div className="flex flex-col gap-2">
            <Link href="/admin/courses/new" className="btn-primary w-full justify-start">
              {pick(locale, "+ إنشاء كورس جديد", "+ Create a course")}
            </Link>
            <Link href="/admin/courses" className="btn-ghost w-full justify-start">
              {pick(locale, "إدارة الكورسات والدروس والفيديوهات", "Manage courses, lessons and videos")}
            </Link>
            <Link href="/admin/requests" className="btn-ghost w-full justify-start">
              {pick(locale, "طلبات فتح الكورسات المدفوعة", "Paid course unlock requests")}
            </Link>
            <Link href="/courses" className="btn-ghost w-full justify-start">
              {pick(locale, "عرض الموقع كما يراه الطالب", "See the site as a student")}
            </Link>
          </div>
        </Card>
      </div>

      {demoCount > 0 ? (
        <Card className="border-amber-500/30 bg-amber-500/[0.06] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base text-amber-100">
                {pick(locale, "محتوى تجريبي موجود", "Demo content present")}
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-6 text-amber-100/70">
                {pick(
                  locale,
                  `يوجد ${demoCount} كورس موسوم كعرض تجريبي (لتجربة الفيديوهات والتقدم). يمكنك حذفه بالكامل بضغطة واحدة قبل إطلاق المنصة.`,
                  `${demoCount} course(s) are marked as demo content (to prove video and progress flows). You can delete all of it in one click before launch.`
                )}
              </p>
            </div>
            <DemoCleanup locale={locale} />
          </div>
        </Card>
      ) : null}
    </div>
  );
}
