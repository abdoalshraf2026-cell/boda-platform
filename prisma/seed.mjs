import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { copyFileSync, existsSync } from "node:fs";
import { promisify } from "node:util";

const prisma = new PrismaClient();
const scrypt = promisify(scryptCb);

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize("NFKC"), salt, 64);
  return `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;
}

const CATEGORIES = [
  {
    slug: "programming-basics",
    nameAr: "أساسيات البرمجة",
    nameEn: "Programming Basics",
    descriptionAr: "ابدأ من الصفر: كيف يفكر المبرمج، الخوارزميات، وحل المشكلات.",
    descriptionEn: "Start from zero: how programmers think, algorithms and problem solving.",
    order: 1,
  },
  {
    slug: "web-development",
    nameAr: "تطوير المواقع",
    nameEn: "Web Development",
    descriptionAr: "HTML وCSS وJavaScript ثم React وNext.js وقواعد البيانات.",
    descriptionEn: "HTML, CSS, JavaScript, then React, Next.js and databases.",
    order: 2,
  },
  {
    slug: "app-development",
    nameAr: "تطوير التطبيقات",
    nameEn: "App Development",
    descriptionAr: "من أساسيات التطبيقات إلى Flutter وDart وتطبيقات Android وiOS.",
    descriptionEn: "From app fundamentals to Flutter, Dart, Android and iOS apps.",
    order: 3,
  },
  {
    slug: "artificial-intelligence",
    nameAr: "الذكاء الاصطناعي",
    nameEn: "Artificial Intelligence",
    descriptionAr: "مقدمة في الذكاء الاصطناعي، أدوات AI، هندسة الأوامر، وبناء تطبيقات.",
    descriptionEn: "AI fundamentals, AI tools, prompt engineering and building AI apps.",
    order: 4,
  },
  {
    slug: "advanced-programming",
    nameAr: "البرمجة المتقدمة",
    nameEn: "Advanced Programming",
    descriptionAr: "Python وPHP وJava وC++ وAPIs وGit وGitHub.",
    descriptionEn: "Python, PHP, Java, C++, APIs, Git and GitHub.",
    order: 5,
  },
  {
    slug: "cybersecurity",
    nameAr: "الأمن السيبراني",
    nameEn: "Cybersecurity",
    descriptionAr: "أساسيات الأمن، حماية المواقع، الشبكات، والاستخدام الأخلاقي للأدوات.",
    descriptionEn: "Security basics, website protection, networks and ethical tool use.",
    order: 6,
  },
];

// The catalogue the user listed in his brief. Seeded as unpublished drafts
// (isDemo = true) so he can fill them with real content; nothing here is
// presented to students until he publishes it.
const CATALOGUE = [
  ["programming-basics", "مقدمة في عالم البرمجة", "Introduction to Programming", "intro-to-programming"],
  ["programming-basics", "أساسيات التفكير المنطقي", "Logical Thinking Basics", "logical-thinking"],
  ["programming-basics", "الخوارزميات", "Algorithms", "algorithms"],
  ["programming-basics", "حل المشكلات", "Problem Solving", "problem-solving"],
  ["web-development", "HTML", "HTML", "html"],
  ["web-development", "CSS", "CSS", "css"],
  ["web-development", "JavaScript", "JavaScript", "javascript"],
  ["web-development", "Bootstrap", "Bootstrap", "bootstrap"],
  ["web-development", "React", "React", "react"],
  ["web-development", "Next.js", "Next.js", "nextjs"],
  ["web-development", "Node.js", "Node.js", "nodejs"],
  ["web-development", "قواعد البيانات", "Databases", "databases"],
  ["web-development", "إنشاء مواقع احترافية", "Professional Websites", "professional-websites"],
  ["app-development", "أساسيات تطوير التطبيقات", "App Development Basics", "app-development-basics"],
  ["app-development", "Flutter", "Flutter", "flutter"],
  ["app-development", "Dart", "Dart", "dart"],
  ["app-development", "تطبيقات Android", "Android Apps", "android-apps"],
  ["app-development", "تطبيقات iOS", "iOS Apps", "ios-apps"],
  ["artificial-intelligence", "مقدمة في الذكاء الاصطناعي", "Introduction to AI", "intro-to-ai"],
  ["artificial-intelligence", "استخدام أدوات AI", "Using AI Tools", "using-ai-tools"],
  ["artificial-intelligence", "هندسة الأوامر", "Prompt Engineering", "prompt-engineering"],
  ["artificial-intelligence", "بناء تطبيقات باستخدام AI", "Building Apps with AI", "building-apps-with-ai"],
  ["artificial-intelligence", "ربط واجهات AI بالمشاريع", "Connecting AI APIs to Projects", "ai-apis-in-projects"],
  ["advanced-programming", "Python", "Python", "python"],
  ["advanced-programming", "PHP", "PHP", "php"],
  ["advanced-programming", "Java", "Java", "java"],
  ["advanced-programming", "C++", "C++", "cpp"],
  ["advanced-programming", "APIs", "APIs", "apis"],
  ["advanced-programming", "Git وGitHub", "Git & GitHub", "git-github"],
  ["cybersecurity", "أساسيات الأمن السيبراني", "Cybersecurity Basics", "cybersecurity-basics"],
  ["cybersecurity", "حماية المواقع", "Website Protection", "website-protection"],
  ["cybersecurity", "أساسيات الشبكات", "Networking Basics", "networking-basics"],
  ["cybersecurity", "الاستخدام الأخلاقي لأدوات الأمن", "Ethical Use of Security Tools", "ethical-security-tools"],
];

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error("Set ADMIN_PASSWORD in .env before seeding: the seed will not invent an admin password.");
  }
  const adminName = process.env.ADMIN_NAME || "Site Admin";

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", status: "ACTIVE" },
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash: await hashPassword(adminPassword),
      role: "ADMIN",
      status: "ACTIVE",
      profile: { create: { headline: "صاحب المنصة" } },
    },
  });
  console.log(`admin: ${admin.email}`);

  const categoryIds = {};
  for (const category of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        nameAr: category.nameAr,
        nameEn: category.nameEn,
        descriptionAr: category.descriptionAr,
        descriptionEn: category.descriptionEn,
        order: category.order,
      },
      create: category,
    });
    categoryIds[category.slug] = row.id;
  }
  console.log(`categories: ${CATEGORIES.length}`);

  let drafts = 0;
  for (const [categorySlug, titleAr, titleEn, slug] of CATALOGUE) {
    const exists = await prisma.course.findUnique({ where: { slug } });
    if (exists) continue;
    await prisma.course.create({
      data: {
        slug,
        titleAr,
        titleEn,
        categoryId: categoryIds[categorySlug],
        summaryAr: `كورس ${titleAr} ضمن مسار ${CATEGORIES.find((c) => c.slug === categorySlug).nameAr}.`,
        summaryEn: `${titleEn} course in the ${CATEGORIES.find((c) => c.slug === categorySlug).nameEn} track.`,
        descriptionAr:
          "هذا الكورس مُدرج من قائمة الكورسات التي حددتها، وينتظر إضافة الأقسام والدروس والفيديوهات من لوحة التحكم قبل النشر.",
        descriptionEn:
          "This course comes from your catalogue list. Add sections, lessons and videos from the admin panel before publishing.",
        level: "BEGINNER",
        isPublished: false,
        isDemo: true,
        durationMinutes: 0,
      },
    });
    drafts += 1;
  }
  console.log(`draft catalogue courses created: ${drafts}`);

  // Two published demo courses that prove the video, progress and player flows.
  const demoCourses = [
    {
      slug: "demo-html",
      titleAr: "مقدمة في HTML (كورس تجريبي)",
      titleEn: "Introduction to HTML (demo course)",
      summaryAr: "كورس تجريبي كامل لتجربة المشاهدة والتقدم والاستئناف. قابل للحذف من لوحة التحكم.",
      summaryEn: "A complete demo course to test playback, progress and resume. Deletable from the admin panel.",
      descriptionAr:
        "هذا كورس تجريبي وليس محتوى تعليمياً حقيقياً. الغرض منه إثبات أن رفع الفيديو، المشاهدة، حفظ الموضع، شريط التقدم، وأزرار الإكمال تعمل فعلياً من قاعدة البيانات.\n\nيمكنك حذفه بالكامل من لوحة التحكم ← نظرة عامة ← حذف المحتوى التجريبي.",
      descriptionEn:
        "This is demo content, not a real lesson. It exists to prove that upload, playback, position saving, progress bars and completion work against the database.\n\nDelete it from Admin → Overview → Delete demo content.",
      categorySlug: "web-development",
      coverKey: "covers/demo-html.jpg",
      sections: [
        {
          titleAr: "القسم الأول: البداية",
          titleEn: "Section 1: Getting started",
          lessons: [
            { titleAr: "ما هي HTML؟", titleEn: "What is HTML?", seconds: 20, video: true },
            { titleAr: "إنشاء أول صفحة", titleEn: "Creating your first page", seconds: 20, video: true },
          ],
        },
        {
          titleAr: "القسم الثاني: العناصر الأساسية",
          titleEn: "Section 2: Basic elements",
          lessons: [
            { titleAr: "العناوين والفقرات", titleEn: "Headings and paragraphs", seconds: 0, video: false },
            { titleAr: "الصور والروابط", titleEn: "Images and links", seconds: 0, video: false },
          ],
        },
        {
          titleAr: "القسم الثالث: مشروع عملي",
          titleEn: "Section 3: Practical project",
          lessons: [{ titleAr: "بناء صفحتك الأولى", titleEn: "Build your first page", seconds: 0, video: false }],
        },
      ],
    },
    {
      slug: "demo-javascript",
      titleAr: "أساسيات JavaScript (كورس تجريبي)",
      titleEn: "JavaScript basics (demo course)",
      summaryAr: "كورس تجريبي ثانٍ لتجربة الاشتراك والتقدم على أكثر من كورس. قابل للحذف.",
      summaryEn: "A second demo course to test enrolling and progress across courses. Deletable.",
      descriptionAr:
        "كورس تجريبي لتجربة تعدد الكورسات ولوحة الطالب. لا يحتوي محتوى تعليمياً حقيقياً.",
      descriptionEn: "Demo course used to test multiple enrolments and the student dashboard. No real content.",
      categorySlug: "web-development",
      coverKey: "covers/demo-js.jpg",
      sections: [
        {
          titleAr: "القسم الأول: الأساسيات",
          titleEn: "Section 1: Fundamentals",
          lessons: [
            { titleAr: "المتغيرات", titleEn: "Variables", seconds: 20, video: true },
            { titleAr: "الدوال", titleEn: "Functions", seconds: 0, video: false },
          ],
        },
      ],
    },
  ];

  for (const demo of demoCourses) {
    const exists = await prisma.course.findUnique({ where: { slug: demo.slug } });
    if (exists) continue;

    const course = await prisma.course.create({
      data: {
        slug: demo.slug,
        titleAr: demo.titleAr,
        titleEn: demo.titleEn,
        summaryAr: demo.summaryAr,
        summaryEn: demo.summaryEn,
        descriptionAr: demo.descriptionAr,
        descriptionEn: demo.descriptionEn,
        categoryId: categoryIds[demo.categorySlug],
        instructorName: "BODA SOFTWARE SOLUTIONS",
        instructorTitle: "الفريق التقني والعلمي",
        level: "BEGINNER",
        coverKey: demo.coverKey,
        durationMinutes: 2,
        isPublished: true,
        isDemo: true,
        publishedAt: new Date(),
      },
    });

    let sectionOrder = 0;
    for (const section of demo.sections) {
      const created = await prisma.courseSection.create({
        data: {
          courseId: course.id,
          titleAr: section.titleAr,
          titleEn: section.titleEn,
          order: sectionOrder++,
        },
      });
      let lessonOrder = 0;
      for (const lesson of section.lessons) {
        let videoId = null;
        if (lesson.video && existsSync("storage/videos/demo-sample.mp4")) {
          // one physical file per lesson, so a preview lesson's file is not
          // the same object as a paid lesson's file
          const storageKey = `videos/demo-${course.slug}-${sectionOrder}-${lessonOrder}.mp4`;
          if (!existsSync(`storage/${storageKey}`)) {
            copyFileSync("storage/videos/demo-sample.mp4", `storage/${storageKey}`);
          }
          const video = await prisma.video.create({
            data: {
              provider: "LOCAL",
              storageKey,
              mimeType: "video/mp4",
              sizeBytes: 240203,
              originalName: "demo-sample.mp4",
              durationSeconds: lesson.seconds,
            },
          });
          videoId = video.id;
        }
        await prisma.lesson.create({
          data: {
            courseId: course.id,
            sectionId: created.id,
            titleAr: lesson.titleAr,
            titleEn: lesson.titleEn,
            descriptionAr: "درس تجريبي لاختبار المشاهدة وحفظ التقدم.",
            descriptionEn: "Demo lesson used to test playback and progress saving.",
            order: lessonOrder++,
            durationSeconds: lesson.seconds,
            isPublished: true,
            isPreview: lessonOrder === 1,
            videoId,
          },
        });
      }
    }
    console.log(`demo course: ${course.slug}`);
  }


  const FAQS = [
    {
      questionAr: "كيف أشترك في كورس؟",
      questionEn: "How do I enrol in a course?",
      answerAr: "أنشئ حساباً مجانياً، ثم افتح صفحة الكورس واضغط «ابدأ الكورس». سيفتح أول درس مباشرة ويظهر الكورس في لوحتك.",
      answerEn: "Create a free account, open the course page and press Start course. The first lesson opens and the course appears on your dashboard.",
    },
    {
      questionAr: "هل يُحفظ مكان توقفي في الفيديو؟",
      questionEn: "Is my video position saved?",
      answerAr: "نعم. يُحفظ موضعك تلقائياً كل عدة ثوانٍ وعند إغلاق الصفحة، وتكمل من نفس النقطة من أي جهاز بعد تسجيل الدخول.",
      answerEn: "Yes. Your position is saved every few seconds and when you leave the page, and you resume from the same point on any device after logging in.",
    },
    {
      questionAr: "كيف أحصل على شهادة إتمام؟",
      questionEn: "How do I get a completion certificate?",
      answerAr: "أكمل كل دروس الكورس، واجتز الاختبار إن كان للكورس اختبار. تُصدر الشهادة تلقائياً برقم فريد وتجدها في صفحة «شهاداتي».",
      answerEn: "Finish every lesson and pass the course quiz if it has one. The certificate is issued automatically with a unique number and appears on your certificates page.",
    },
    {
      questionAr: "هل أستطيع المشاهدة من الهاتف؟",
      questionEn: "Can I watch on my phone?",
      answerAr: "نعم، المنصة تعمل على الهاتف والتابلت والكمبيوتر، والمشغّل يدعم ملء الشاشة وسرعة التشغيل.",
      answerEn: "Yes. The platform works on phone, tablet and desktop, and the player supports fullscreen and playback speed.",
    },
    {
      questionAr: "كيف أتواصل مع الفريق؟",
      questionEn: "How do I contact the team?",
      answerAr: "من صفحة «تواصل معنا» عبر تيليجرام @Abdo_ai22 أو بنموذج التواصل، وسيصلك الرد على بريدك.",
      answerEn: "From the contact page via Telegram @Abdo_ai22 or the contact form, and the reply arrives by email.",
    },
    {
      questionAr: "هل الكورسات مجانية؟",
      questionEn: "Are the courses free?",
      answerAr: "كل الكورسات المنشورة حالياً مجانية بالكامل. أي كورس مدفوع مستقبلاً سيظهر سعره بوضوح قبل الاشتراك.",
      answerEn: "Every published course is currently free. Any paid course in future will show its price clearly before you enrol.",
    },
  ];

  for (const [index, faq] of FAQS.entries()) {
    const exists = await prisma.faq.findFirst({ where: { questionAr: faq.questionAr } });
    if (exists) continue;
    await prisma.faq.create({ data: { ...faq, order: index, isPublished: true } });
  }
  console.log(`faqs: ${await prisma.faq.count()}`);

  console.log("seed done");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
