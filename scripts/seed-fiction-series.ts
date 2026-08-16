/**
 * Property-and-money fiction seed. Human voice, no template labels.
 * Always labeled FICTION — never news / never investment advice.
 */
import { PrismaClient } from "@prisma/client";
import { readingTimeMinutes, slugify } from "../lib/utils";

const prisma = new PrismaClient();

const img = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?w=${w}&h=${Math.round(w * 0.62)}&auto=format&fit=crop&q=90`;

type Episode = {
  headline: string;
  dek: string;
  cliffhanger: string;
  body: string[];
  image: string;
};

const RETIRE_SLUGS = [
  "night-shift-nairobi",
  "the-algorithm-ward",
  "letters-from-the-waiting-room",
];

const SERIES: {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  coverImageUrl: string;
  episodes: Episode[];
}[] = [
  {
    slug: "the-westlands-envelope",
    title: "The Westlands Envelope",
    tagline: "The copy arrived before the original went missing.",
    description:
      "A land-registry clerk finds her own name on a Kilimani title she did not file. Fiction. Not news.",
    coverImageUrl: img("photo-1486406146926-c627a92ad1ab"),
    episodes: [
      {
        headline: "The envelope was already under her keyboard",
        dek: "No stamp. Her name in ballpoint that pressed through the paper.",
        cliffhanger: "On the landing someone had written 5:15 in pencil. It was 5:12.",
        image: img("photo-1497366216548-37526070297c"),
        body: [
          "Joyce left the registry at twenty to five because the photocopier jammed and she refused to stay and fight it. The envelope was under her keyboard.",
          "Inside: a copy of a title. Kilimani. A plot number she had filed that morning for somebody else. She checked the stack. The original was gone.",
          "Rain turned Waiyaki Way into a single red brake light. She called her brother. He said, “If it’s a copy, you’re already late.”",
          "At the stage a man in a navy sweater was reading the same plot number off a crumpled printout. He looked up, then didn’t.",
        ],
      },
      {
        headline: "The buyer on the file had been dead for eleven months",
        dek: "The advocate’s secretary did not ask for ID. She asked for the envelope.",
        cliffhanger: "The secretary whispered, “Don’t use the lift. He watches the CCTV.”",
        image: img("photo-1454165804606-c3d57bc86b40"),
        body: [
          "The advocate’s office smelled of toner and overbrewed tea. Joyce put the copy on the counter and waited.",
          "“This name,” the secretary said, tapping the deceased buyer, “has been signing things. That’s a talent.”",
          "Joyce asked who instructed the transfer. The secretary wrote a mobile number on the back of a receipt and slid it over without looking up.",
          "In the corridor the navy sweater was gone. The CCTV dome in the ceiling had a fresh sticker: OUT OF ORDER. The glue was still wet.",
        ],
      },
      {
        headline: "The plot had two beacons and three owners",
        dek: "Surveyors argue with GPS. Families argue with time.",
        cliffhanger: "Her brother sent a pin. Not Kilimani. Syokimau. ‘Come now. They’ve started the wall.’",
        image: img("photo-1503387762-592deb58ef4e"),
        body: [
          "The number on the receipt rang twice and died. Joyce took a matatu to the site anyway.",
          "A half-built wall, sand, a dog that didn’t bark. Two concrete beacons. The neighbour said three families had receipts for the same corner.",
          "She photographed the beacons. A boy selling water said a Prado came at lunch and the driver paid in cash to ‘pause the argument.’",
          "On the way back her phone buzzed with a screenshot of her own registry login. Time-stamped after she had left.",
        ],
      },
      {
        headline: "She went back for the original. The drawer was labelled with her birthday",
        dek: "Someone wanted her to open it. That was the point.",
        cliffhanger: "Inside the drawer: the original title, and a bus ticket to Dubai in her name.",
        image: img("photo-1521791136064-7986c2920216"),
        body: [
          "Night security at the registry knew Joyce. He let her in because she still had a lanyard and a story about a forgotten USB.",
          "Drawer 14. Her birthday, written in the same ballpoint. She almost left it.",
          "The original title was there, clipped to a bus ticket. JKIA to DXB. Open return. Her name spelled correctly, which her bank never managed.",
          "She took the title. Left the ticket. Outside, the navy sweater was sitting in a taxi with the engine running.",
        ],
      },
    ],
  },
  {
    slug: "quiet-money",
    title: "Quiet Money",
    tagline: "The plot in her name was not a plot she had bought.",
    description:
      "A nurse in Birmingham gets a call about two acres in Kitengela. Fiction about diaspora money and the people who spend it first.",
    coverImageUrl: img("photo-1512453979798-5ea266f8880c"),
    episodes: [
      {
        headline: "The agent called her ‘sister’ before he said the acreage",
        dek: "Two acres. Near the tarmac. Already fenced, he said, which is how you know it isn’t.",
        cliffhanger: "He sent a photo of a gate. Her mother’s kanga was hanging on it.",
        image: img("photo-1560518883-ce09059eeffa"),
        body: [
          "Amina was on a break behind the hospital when the Kenyan number came through. She almost let it die.",
          "“Sister, congratulations,” the man said. “The transfer went through last week.” She did not own land. She owned a used Fiesta and a Sacco statement she was afraid to open.",
          "He spoke like someone reading a script next to a generator. Two acres. Kitengela. Her name as it appears on her passport, including the extra n her father added in 1994.",
          "She asked who paid. He laughed, then stopped laughing. “Your uncle in Industrial Area. You should thank him before the other family does.”",
        ],
      },
      {
        headline: "Uncle Githu had been buried in April. The MPESA was dated May",
        dek: "Grief does not close a till.",
        cliffhanger: "The till number belonged to a hardware shop in Pipeline. The owner said a woman in a nurse’s fleece collected the cash.",
        image: img("photo-1554224155-6726b3ff858f"),
        body: [
          "Amina’s mother sent a voice note from Kayole. “Githu is dead. Do not let them use his name to sell you air.”",
          "The MPESA message sat in a forwarded chain: 480,000, narrative PLOT47, recipient a till. Date: 11 May. Funeral: 19 April.",
          "She called the till. A man answered over a radio. “Nurse fleece, yes. She said she was the niece from UK. We don’t keep faces. We keep receipts.”",
          "Amina looked at her own fleece on the chair. Navy. Hospital logo. She had not been in Nairobi since Christmas.",
        ],
      },
      {
        headline: "The gate in the photo was her aunt’s old plot — sold in 2019",
        dek: "They had recycled the fence and the story.",
        cliffhanger: "A second call, different voice: ‘If you fly, use the evening Emirates. Morning is watched.’",
        image: img("photo-1449844908441-88298767d95a"),
        body: [
          "She zoomed the gate until the kanga pattern matched a photo from her cousin’s wedding. Same stain. Same missing slat.",
          "That land had been sold to a teacher cooperative. The teacher cooperative had put up a church. The church had a Facebook page with last Sunday’s service, and no fence like that.",
          "The agent’s number was now ‘Not in service.’ The WhatsApp still showed two ticks.",
          "Amina booked nothing. She forwarded the photo to her mother and went back to the ward. The call log kept a UK number she did not remember saving.",
        ],
      },
    ],
  },
  {
    slug: "plot-47",
    title: "Plot 47",
    tagline: "The GPS said the boundary had moved in the night.",
    description:
      "A surveyor in Kitengela walks the same line until the line refuses to stay. Fiction.",
    coverImageUrl: img("photo-1500382017468-9049fed747ef"),
    episodes: [
      {
        headline: "The beacon was a metre west of where he buried it",
        dek: "Concrete does not walk. People move it, then swear at the machine.",
        cliffhanger: "His assistant held up the old photo. Same beacon. Different tree.",
        image: img("photo-1464226184884-fa280b87c399"),
        body: [
          "Mutiso hated clients who arrived with a printout from Google Earth and a cousin who ‘knows land.’ This morning he had both.",
          "He found the beacon. The paint was his. The position was not. The GPS argued with him in a polite American voice.",
          "The cousin said, “Machines lie when the government wants them to.” Mutiso did not answer. He took a photo of the tree that used to shade the mark. The tree was gone. A stump. Fresh sawdust.",
          "His assistant, Chebet, held up last month’s photo. Same beacon number. A jacaranda in leaf. “Sir,” she said, “jacarandas do not migrate.”",
        ],
      },
      {
        headline: "The title office had two files with the same green sticker",
        dek: "One file had a survey plan. The other had a prayer.",
        cliffhanger: "A clerk said the prayer file was collected by a woman who signed as Chebet.",
        image: img("photo-1450101499163-c8848c66ca85"),
        body: [
          "They drove into town because the county wifi was a rumour. The registry clerk recognised Mutiso and did not look pleased.",
          "Two files. Same plot. Same sticker. One had Mutiso’s plan from March. The other had a handwritten note: <em>God is able</em>, and a signature that might have been a bird.",
          "Chebet went quiet. The clerk said, “Your assistant collected the second one yesterday. She had your stamp.”",
          "Chebet’s stamp was in the car, in a tin, under a banana. She showed him. The clerk shrugged like a man who had already been paid.",
        ],
      },
      {
        headline: "He walked the line at 5 a.m. so nobody could move it while he watched",
        dek: "Somebody still did.",
        cliffhanger: "At sunrise the beacon was back where he had buried it. The stump was gone. The jacaranda was not.",
        image: img("photo-1472214103451-9374bd1c798e"),
        body: [
          "Mutiso slept in the car. Chebet refused to go home. They drank milky tea from a flask that tasted of onion.",
          "At 5:02 a pickup without lights rolled along the fence and stopped. Two men. A jerrycan. They did not see the surveyor until the dog did.",
          "Nobody ran. That was worse. One man said, “Tell your client the wall goes up Monday. You can measure it after.”",
          "They left the jerrycan. Diesel. Mutiso did not call the police. He called the client. The client did not pick up. The GPS, for the first time, agreed with him.",
        ],
      },
    ],
  },
];

async function main() {
  const author =
    (await prisma.author.findFirst({ where: { slug: "maya-chen" } })) ||
    (await prisma.author.findFirst()) ||
    (await prisma.author.findFirst({ where: { slug: "amina-wanjiku" } }));
  if (!author) throw new Error("No author — run db:seed first");

  const blog = await prisma.category.upsert({
    where: { slug: "blog" },
    update: { name: "Blog" },
    create: {
      name: "Blog",
      slug: "blog",
      description: "Insights, explainers, and serialized fiction from Habari Mali",
      isHealthcare: false,
      allowAutoPublish: false,
      requireHumanApproval: true,
      sortOrder: 12,
    },
  });

  const retire = await prisma.article.findMany({
    where: { isFiction: true, series: { slug: { in: [...RETIRE_SLUGS, ...SERIES.map((s) => s.slug)] } } },
    select: { id: true },
  });
  if (retire.length) {
    await prisma.article.deleteMany({ where: { id: { in: retire.map((o) => o.id) } } });
  }
  await prisma.series.deleteMany({ where: { slug: { in: RETIRE_SLUGS } } });

  let created = 0;
  for (const [si, s] of SERIES.entries()) {
    const series = await prisma.series.upsert({
      where: { slug: s.slug },
      update: {
        title: s.title,
        description: `${s.tagline} ${s.description}`,
        coverImageUrl: s.coverImageUrl,
        isFiction: true,
        status: "ONGOING",
        sortOrder: si,
      },
      create: {
        slug: s.slug,
        title: s.title,
        description: `${s.tagline} ${s.description}`,
        coverImageUrl: s.coverImageUrl,
        isFiction: true,
        status: "ONGOING",
        sortOrder: si,
      },
    });

    const total = s.episodes.length;
    for (let i = 0; i < s.episodes.length; i++) {
      const e = s.episodes[i]!;
      const epNum = i + 1;
      const slug = slugify(`${s.slug}-ep${epNum}-${e.headline}`).slice(0, 80);
      const note = `<aside class="fiction-banner">Fiction · Episode ${epNum} of ${total}</aside>`;
      const bodyHtml = `${note}\n${e.body.map((p) => `<p>${p}</p>`).join("\n")}\n<p>${e.cliffhanger}</p>`;
      const publishedAt = new Date(Date.now() - (total - i) * 36e5 * (si + 1));

      await prisma.article.create({
        data: {
          title: e.headline,
          slug,
          subtitle: e.dek,
          body: bodyHtml,
          excerpt: e.dek,
          featuredImageUrl: e.image,
          featuredImageAlt: `${s.title} — fiction`,
          authorId: author.id,
          categoryId: blog.id,
          editorialStatus: "PUBLISHED",
          contentType: "FICTION",
          isFiction: true,
          seriesId: series.id,
          episodeNumber: epNum,
          cliffhanger: e.cliffhanger.replace(/<[^>]+>/g, ""),
          publishedAt,
          readingTimeMinutes: Math.max(2, readingTimeMinutes(bodyHtml)),
          medicalDisclaimerRequired: false,
          claimRisk: "NONE",
          factCheckStatus: "NOT_REQUIRED",
          audienceScope: "GLOBAL",
          localeLabel: `Episode ${epNum}/${total}`,
          seoTitle: `${e.headline} · ${s.title}`,
          seoDescription: e.dek,
          searchText: `${e.headline} ${e.dek} ${s.title} fiction`.toLowerCase(),
        },
      });
      created += 1;
    }
  }

  console.log(JSON.stringify({ series: SERIES.length, episodes: created }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
