import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_CATEGORIES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  ROLES,
} from "../lib/constants";
import { readingTimeMinutes, slugify } from "../lib/utils";

const prisma = new PrismaClient();

async function main() {
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: key },
    });
  }

  for (const name of ROLES) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { description: name },
      create: { name, description: name },
    });
    const permKeys = ROLE_PERMISSIONS[name] ?? [];
    for (const key of permKeys) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key } });
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: permission.id },
        },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  const password = process.env.ADMIN_PASSWORD || "admin123!";
  if (process.env.NODE_ENV === "production" && password === "admin123!") {
    throw new Error(
      "Refusing to seed production with default ADMIN_PASSWORD. Set ADMIN_PASSWORD to a strong value.",
    );
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const adminEmail = process.env.ADMIN_EMAIL || "admin@medinsight.news";
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: process.env.ADMIN_PASSWORD ? { passwordHash } : {},
    create: {
      email: adminEmail,
      name: "MedInsight Admin",
      passwordHash,
    },
  });
  const superAdmin = await prisma.role.findUniqueOrThrow({ where: { name: "Super Admin" } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: superAdmin.id } },
    update: {},
    create: { userId: admin.id, roleId: superAdmin.id },
  });

  const editorAuthor = await prisma.author.upsert({
    where: { slug: "maya-chen" },
    update: {},
    create: {
      name: "Maya Chen",
      slug: "maya-chen",
      bio: "Senior health correspondent covering global health systems and medical innovation.",
      credentials: "MPH, former WHO communications fellow",
      isMedical: false,
    },
  });

  const medicalReviewer = await prisma.author.upsert({
    where: { slug: "dr-james-okonkwo" },
    update: {},
    create: {
      name: "Dr. James Okonkwo",
      slug: "dr-james-okonkwo",
      bio: "Physician and medical reviewer specializing in evidence-based clinical communication.",
      credentials: "MD, Internal Medicine",
      isMedical: true,
    },
  });

  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        isHealthcare: cat.isHealthcare,
        allowAutoPublish: cat.allowAutoPublish,
        requireHumanApproval: cat.requireHumanApproval,
        sortOrder: cat.sortOrder,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: `${cat.name} coverage from MedInsight`,
        isHealthcare: cat.isHealthcare,
        allowAutoPublish: cat.allowAutoPublish,
        requireHumanApproval: cat.requireHumanApproval,
        sortOrder: cat.sortOrder,
      },
    });
  }

  const healthcare = await prisma.category.findUniqueOrThrow({ where: { slug: "healthcare" } });
  const research = await prisma.category.findUniqueOrThrow({ where: { slug: "medical-research" } });
  const aiHealth = await prisma.category.findUniqueOrThrow({ where: { slug: "ai-healthcare" } });
  const wellness = await prisma.category.findUniqueOrThrow({ where: { slug: "wellness" } });
  const business = await prisma.category.findUniqueOrThrow({ where: { slug: "business" } });
  const policy = await prisma.category.findUniqueOrThrow({ where: { slug: "policy" } });

  const sampleArticles = [
    {
      title: "WHO urges faster pandemic treaty talks as surveillance gaps persist",
      subtitle: "Global health officials warn that uneven laboratory capacity still leaves regions exposed.",
      categoryId: healthcare.id,
      contentType: "NEWS",
      body: `<p>International health negotiators are pressing for clearer commitments on pathogen sharing and financing as talks on a pandemic agreement continue.</p>
<p>Officials say the next phase must address laboratory networks, equitable access to medical countermeasures, and transparent reporting—without claiming clinical guidance for individual patients.</p>
<p>MedInsight will continue tracking the negotiations and linking to primary documents as they are released.</p>`,
    },
    {
      title: "AI triage tools show promise—and new validation demands—in emergency care",
      subtitle: "Hospital systems weigh accuracy gains against workflow, liability, and equity risks.",
      categoryId: aiHealth.id,
      contentType: "NEWS",
      body: `<p>Health systems piloting AI-assisted triage report faster routing for some presentations, while researchers emphasize the need for prospective validation and local performance monitoring.</p>
<p>Experts interviewed for this briefing stressed that tools must remain decision support—not autonomous diagnosis—and that high-risk clinical claims require human review before publication.</p>`,
    },
    {
      title: "Landmark trial redesigns how rare-disease evidence reaches regulators",
      subtitle: "Adaptive protocols and shared control arms are reshaping research timelines.",
      categoryId: research.id,
      contentType: "RESEARCH",
      body: `<p>A multi-center consortium published methods for pooling external controls in rare-disease studies, aiming to reduce placebo exposure while preserving rigor.</p>
<p>The paper does not constitute medical advice; clinicians should consult peer-reviewed sources and regulatory guidance before changing practice.</p>`,
    },
    {
      title: "Employers expand mental wellness benefits—with uneven outcomes",
      subtitle: "Access improves on paper, but utilization and culturally competent care still lag.",
      categoryId: wellness.id,
      contentType: "NEWS",
      body: `<p>Corporate benefits teams are adding digital mental health programs, yet employee surveys show awareness and trust remain barriers.</p>
<p>Public health researchers caution against equating app availability with improved population outcomes without measurement.</p>`,
    },
    {
      title: "Hospital systems navigate thin margins amid drug pricing reforms",
      subtitle: "CFOs and pharmacy leaders model supply-chain exposure for specialty therapies.",
      categoryId: business.id,
      contentType: "NEWS",
      body: `<p>Health-system finance leaders are stress-testing budgets as policy changes and manufacturer contracts shift the cost of specialty drugs.</p>
<p>Analysts say transparency requirements may help purchasers—but only if data arrives in usable formats.</p>`,
    },
    {
      title: "National health policy brief: primary care workforce incentives",
      subtitle: "Lawmakers debate loan relief and rural practice subsidies.",
      categoryId: policy.id,
      contentType: "NEWS",
      body: `<p>Draft legislation would expand loan repayment for clinicians practicing in underserved regions, with reporting requirements tied to retention.</p>
<p>Advocacy groups argue incentives must pair with infrastructure and digital connectivity investments.</p>`,
    },
  ];

  for (const sample of sampleArticles) {
    const slug = slugify(sample.title);
    const bodyText = sample.body.replace(/<[^>]+>/g, " ");
    await prisma.article.upsert({
      where: { slug },
      update: {},
      create: {
        title: sample.title,
        slug,
        subtitle: sample.subtitle,
        body: sample.body,
        excerpt: sample.subtitle,
        authorId: editorAuthor.id,
        categoryId: sample.categoryId,
        editorialStatus: "PUBLISHED",
        contentType: sample.contentType,
        publishedAt: new Date(),
        readingTimeMinutes: readingTimeMinutes(bodyText),
        medicalDisclaimerRequired: true,
        medicalReviewerId: medicalReviewer.id,
        lastReviewedAt: new Date(),
        factCheckStatus: "VERIFIED",
        seoTitle: sample.title,
        seoDescription: sample.subtitle,
        searchText: `${sample.title} ${sample.subtitle} ${bodyText}`.toLowerCase(),
        featuredImageUrl: `https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&auto=format&fit=crop`,
        featuredImageAlt: "Healthcare and medical research imagery",
        citations: {
          create: [
            {
              label: "Primary reporting notes",
              url: "https://medinsight.news/about",
              note: "Editorial synthesis with attribution to public statements",
            },
          ],
        },
      },
    });
  }

  await prisma.source.upsert({
    where: { slug: "newsapi" },
    update: {},
    create: {
      name: "NewsAPI",
      slug: "newsapi",
      websiteUrl: "https://newsapi.org",
      apiProvider: "newsapi",
      credibility: 70,
      notes: "Licensed API; store metadata and generate original briefs only",
    },
  });

  await prisma.newsletter.upsert({
    where: { slug: "daily-digest" },
    update: {},
    create: {
      name: "Daily Digest",
      slug: "daily-digest",
      description: "A concise daily briefing on healthcare and related news.",
      frequency: "daily",
      topicSlugs: JSON.stringify(["healthcare", "medical-research", "ai-healthcare"]),
    },
  });

  await prisma.newsletter.upsert({
    where: { slug: "weekly-healthcare" },
    update: {},
    create: {
      name: "Weekly Healthcare Briefing",
      slug: "weekly-healthcare",
      description: "Week-in-review for clinicians, policymakers, and industry readers.",
      frequency: "weekly",
      topicSlugs: JSON.stringify(["healthcare", "policy", "pharmaceuticals"]),
    },
  });

  for (const job of [
    { name: "ingest", cronExpr: "*/30 * * * *", configJson: JSON.stringify({ maxArticles: 20 }) },
    { name: "autopublish", cronExpr: "*/15 * * * *", configJson: JSON.stringify({ maxDaily: 12 }) },
    { name: "social", cronExpr: "*/10 * * * *", configJson: "{}" },
    { name: "newsletter-draft", cronExpr: "0 6 * * *", configJson: "{}" },
  ]) {
    await prisma.scheduledJob.upsert({
      where: { name: job.name },
      update: job,
      create: job,
    });
  }

  await prisma.setting.upsert({
    where: { key: "autopost.maxDaily" },
    update: { value: "12" },
    create: { key: "autopost.maxDaily", value: "12" },
  });
  await prisma.setting.upsert({
    where: { key: "autopost.minCredibility" },
    update: { value: "60" },
    create: { key: "autopost.minCredibility", value: "60" },
  });
  await prisma.setting.upsert({
    where: { key: "editorial.defaultTone" },
    update: { value: "precise, international, non-sensational" },
    create: { key: "editorial.defaultTone", value: "precise, international, non-sensational" },
  });

  await prisma.directoryListing.upsert({
    where: { slug: "example-university-hospital" },
    update: {},
    create: {
      name: "Example University Hospital",
      slug: "example-university-hospital",
      type: "HOSPITAL",
      description: "Illustrative directory listing for architecture validation.",
      city: "Geneva",
      country: "Switzerland",
      websiteUrl: "https://medinsight.news",
      isVerified: true,
      isFeatured: true,
      servicesJson: JSON.stringify(["Emergency", "Cardiology", "Research"]),
    },
  });

  await prisma.setting.upsert({
    where: { key: "news.enabled" },
    update: { value: "true" },
    create: { key: "news.enabled", value: "true" },
  });
  await prisma.setting.upsert({
    where: { key: "news.provider" },
    update: { value: "rss" },
    create: { key: "news.provider", value: "rss" },
  });
  await prisma.setting.upsert({
    where: { key: "news.query" },
    update: {},
    create: {
      key: "news.query",
      value: "health OR healthcare OR medicine OR public health",
    },
  });
  await prisma.setting.upsert({
    where: { key: "news.maxArticles" },
    update: {},
    create: { key: "news.maxArticles", value: "20" },
  });
  await prisma.setting.upsert({
    where: { key: "news.autoDraft" },
    update: {},
    create: { key: "news.autoDraft", value: "true" },
  });
  await prisma.setting.upsert({
    where: { key: "news.rssFeeds" },
    update: {},
    create: {
      key: "news.rssFeeds",
      value: JSON.stringify([
        "https://www.theguardian.com/society/health/rss",
        "https://www.who.int/rss-feeds/news-english.xml",
        "https://feeds.bbci.co.uk/news/health/rss.xml",
        "https://www.sciencedaily.com/rss/health_medicine.xml",
        "https://medicalxpress.com/rss-feed/",
      ]),
    },
  });

  await prisma.source.upsert({
    where: { slug: "healthcare-rss" },
    update: {
      name: "Curated Healthcare RSS",
      apiProvider: "rss",
      credibility: 75,
      isApproved: true,
    },
    create: {
      name: "Curated Healthcare RSS",
      slug: "healthcare-rss",
      websiteUrl: "https://medinsight.news",
      apiProvider: "rss",
      credibility: 75,
      notes: "Default free provider — WHO, NIH, Guardian Health, ScienceDaily, MedicalXpress",
    },
  });

  console.log("Seed complete. Admin: admin@medinsight.news / admin123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
