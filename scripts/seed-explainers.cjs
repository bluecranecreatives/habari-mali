/* Seed original explainer articles for the blog desk. Idempotent by slug. */
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const IMG = (title) =>
  `/api/card?t=${encodeURIComponent(title.slice(0, 110))}&c=explainers&v=4`;

const ARTICLES = [
  {
    slug: "mobile-moneys-next-act-from-transfers-to-credit",
    title: "Mobile money's next act: from transfers to credit",
    subtitle:
      "The rails that moved cash now move data — and data is the underwriting engine for a new credit market.",
    excerpt:
      "Mobile money solved a distribution problem: getting money to a shop, a village, a relative. The harder problem is credit, and the answer increasingly comes from transaction data rather than collateral.",
    daysAgo: 2,
    body: `
<p>When M-Pesa launched in Kenya in 2007, its pitch was simple: send money home without a bus ride. Almost two decades later the service has become the country's default payment layer, and mobile money has spread across the continent to more than a billion registered accounts. The next decade is not about moving money. It is about what the movement of money reveals.</p>

<h2>Where the value sits</h2>
<p>The original business model is straightforward: a small fee on cash-in, cash-out and transfers, with an agent network that does the last mile. That model rewards scale and agent density. Kenya's four major carriers and their agent networks now process the equivalent of a large share of GDP in transactions a year. The revenue is real but thin per transaction, and competition from bank wallets and interoperable platforms has compressed fees.</p>
<p>The more interesting layer is credit. Products like Safaricom's M-Shwari, launched in 2012 with the Commercial Bank of Africa, and the overdraft facility Fuliza, launched in 2019, demonstrated that repayment behaviour on a mobile wallet can support lending with minimal paperwork. The loan is small, short and priced on observed cash-flow rather than on collateral — because there is no collateral. That is the central innovation: transaction history as credit history.</p>

<h2>Why data underwriting works — and where it breaks</h2>
<p>Mobile money records give a lender something a credit bureau in a cash economy cannot: frequency, consistency and responsiveness of flows. A borrower whose wallet receives a salary and pays bills on time is a very different risk from one whose inflows are irregular. Lending against those signals works best in small ticket sizes and short tenors, where a missed payment is a minor loss and the feedback loop is fast.</p>
<p>It breaks in three places. First, over-indebtedness: when multiple lenders price off the same behavioural data, a borrower can end up servicing several loans from the same inflows, and the credit bureaus get paid twice for discovering the same cash flow. Kenya has tightened reporting rules in response. Second, fraud: SIM swaps and social engineering attacks target exactly the credibility of the account history. Third, exclusion at the edges: the poorest users have thin histories and are priced as high risks, no matter how good their cash management is.</p>

<h2>The regulatory pivot</h2>
<p>Regulators have moved from a light-touch approach to active design. Kenya's Central Bank has published payment system strategy documents that push for interoperability, open data and consumer protection; the Data Protection Act sets rules on using transaction data; and credit reference rules govern how default is recorded. The direction across the continent is broadly similar: maintain innovation but put guardrails around identity, consent and recourse.</p>

<h2>What to watch</h2>
<ul>
<li>Interoperability pricing: whether transferring between networks stays cheap enough to keep the network effect alive.</li>
<li>Credit reporting discipline, especially multiple-borrowing patterns that end in default.</li>
<li>Agent economics, since rural cash-in and cash-out remain the physical bottleneck.</li>
<li>Fraud losses and SIM-swap controls, which determine whether trust in the wallet holds.</li>
</ul>

<h2>Sources</h2>
<ul>
<li>GSMA, State of the Industry Report on Mobile Money, gsma.com.</li>
<li>Central Bank of Kenya, national payments strategy and payment statistics, centralbank.go.ke.</li>
<li>Safaricom, M-Pesa and M-Shwari service documentation, safaricom.co.ke.</li>
</ul>
`,
  },
  {
    slug: "why-african-sovereign-debt-restructurings-take-years",
    title: "Why African sovereign debt restructurings take years",
    subtitle:
      "A default is a headline. A restructuring is a negotiation with a dozen parties who each want to be the last to move.",
    excerpt:
      "Zambia, Ghana and Ethiopia all defaulted in recent years. The delays that followed are not administrative slowness; they are the design of a creditor system with no single referee.",
    daysAgo: 5,
    body: `
<p>When a country runs out of dollars to service its debt, the problem is arithmetic before it is political. The restructuring that follows is where the years disappear. Zambia defaulted in November 2020 and only completed its bondholder restructuring in mid-2024. Ghana's process, with a bond exchange completed in late 2024, took roughly two years from default. Ethiopia, which defaulted in December 2023, spent more than a year in negotiations with private creditors. None of this is unusual by historical standards, and that is the point.</p>

<h2>A creditor universe, not a creditor</h2>
<p>Sovereign debt is held by very different institutions with very different incentives. Multilateral lenders such as the IMF and World Bank are treated as preferred creditors and do not restructure in the ordinary sense. Official bilateral creditors — countries, often organised in the Paris Club — negotiate together. Private creditors, from bondholders to banks, negotiate through committees. Domestic creditors include pension funds and banks holding local-currency paper. Each group must be persuaded that the deal is acceptable in comparison to the others. This is what the phrase "comparability of treatment" means, and enforcing it among independent actors is the core difficulty.</p>

<h2>The Common Framework and its limits</h2>
<p>The G20 launched the Common Framework in late 2020 to bring in non-Paris Club creditors, notably China, into coordinated negotiations. It created an official creditor committee and required IMF involvement. It did not create a referee with power to impose terms. When one creditor group holds out, the process stalls. Zambia's negotiation needed repeated rounds to align official creditors before bondholders could be engaged, because private creditors would not move until the official sector's terms were clear.</p>

<h2>The IMF's role</h2>
<p>The IMF provides the analytical anchor: a debt sustainability analysis that estimates how much relief a country needs to restore viability. That analysis becomes the floor for negotiations. It is also where delay shows up: the DSA depends on assumptions about growth and financing that can change, and each change reopens the negotiation. In Ghana's case and Ethiopia's, sustained rounds of macro adjustment were needed before the numbers stabilised.</p>

<h2>Why this matters beyond finance</h2>
<p>Extended negotiation is not costless. Around it, spending is compressed, the currency is under pressure and the domestic banking system holds restructured paper that pays less than promised. Reaching an agreement quickly matters because delay transfers cost from creditors to citizens.</p>

<h2>What to watch</h2>
<ul>
<li>Whether the Common Framework evolves into something with real coordination power, including on timelines.</li>
<li>Participation rates in bond exchanges: a high percentage back-to-back prevents holdouts from relitigating terms.</li>
<li>Domestic debt treatment, often the largest and least discussed part of the burden.</li>
<li>Post-restructuring credit access: what spread the country pays when it borrows again.</li>
</ul>

<h2>Sources</h2>
<ul>
<li>IMF, debt sustainability analyses and sovereign debt restructuring documents, imf.org.</li>
<li>Paris Club, terms of treatment, clubdeparis.org.</li>
<li>World Bank, International Debt Statistics, worldbank.org.</li>
</ul>
`,
  },
  {
    slug: "fintech-after-the-funding-winter",
    title: "Fintech after the funding winter: unit economics 101",
    subtitle:
      "The free-money era forgave bad maths. The current one does not, and that is good news for the sector.",
    excerpt:
      "African fintech raised record capital in 2021, then watched it dry up. What survived is a discipline: measure every customer, every transaction and every dollar of risk.",
    daysAgo: 7,
    body: `
<p>In 2021 and early 2022, African fintechs raised money at a pace that made growth a strategy in itself. Then global venture funding tightened, and the sector discovered a hard truth: a payment company with a great app and no path to margin is a grant, not a business. The adjustment has been painful, but it forced the industry to learn a language it had postponed: unit economics.</p>

<h2>The four numbers that matter</h2>
<p>Unit economics for a fintech comes down to four figures. Customer acquisition cost is what it takes to acquire an active user, measured in the money and time spent on marketing, referrals and sales. Lifetime value is the discounted stream of revenue that user generates. The take rate is the percentage of each transaction the company keeps after processing, partner and float costs. The cost of risk is the amount lost to fraud and default per unit of volume or credit extended.</p>
<p>A company is viable when lifetime value exceeds acquisition cost by a healthy multiple, and when the take rate minus risk and operating cost leaves something. Growth at any price is just borrowing from future investors. The companies that survived the winter had already been measuring these numbers.</p>

<h2>Where African fintech revenue actually comes from</h2>
<p>There are a handful of durable models. Merchant acceptance generates take-rate revenue on payments and grows with merchant volume. Float income earns interest on money held between transactions — pleasant but dependent on rate cycles. Lending earns net interest margin, with the cost of risk as the main threat. Subscription software for small businesses earns recurring revenue but faces churn. Cross-border corridors earn spread on remittances and trade payments.</p>
<p>Each model fails in a specific way. Payments fail on take rate compression. Lending fails on underwriting. Cross-border fails on compliance and currency controls. Software fails on churn. Investors learned to ask which failure mode a company had after a bad quarter.</p>

<h2>Why the adjustment was healthy</h2>
<p>The drought in growth-stage capital rebuilt discipline. Companies cut burn, raised prices and moved down-market into segments they had ignored. Two structural trends helped: the continued adoption of digital payments made acquisition cheaper in dense markets, and the buildout of shared infrastructure — identity systems, payment switches, credit bureaus — lowered integration costs.</p>

<h2>What to watch</h2>
<ul>
<li>Disclosed profitability claims: check whether they are operating or net, and whether they exclude credit losses.</li>
<li>Funding mix: equity is scarcer, so debt facilities and revenue-based financing carry more weight.</li>
<li>Licensing strategy: a banking licence changes the revenue model and the capital requirements.</li>
<li>Fraud losses, the fastest way for a payments company to move from profitable to insolvent.</li>
</ul>

<h2>Sources</h2>
<ul>
<li>GSMA, mobile money industry reports, gsma.com.</li>
<li>Africa: The Big Deal, startup funding data, thebigdeal.substack.com.</li>
<li>Central bank payment and licensing regulations, including Central Bank of Kenya and Bank of Ghana, respective official sites.</li>
</ul>
`,
  },
  {
    slug: "the-afcfta-rulebook-explained",
    title: "The AfCFTA rulebook, explained",
    subtitle:
      "The continent's trade agreement is not a single door. It is a set of schedules, and the rules of origin decide who gets through.",
    excerpt:
      "The African Continental Free Trade Area covers a market of more than a billion people. Whether a product travels duty-free depends on a rulebook most traders have never seen.",
    daysAgo: 10,
    body: `
<p>The African Continental Free Trade Area came into force in 2019 and trading under the agreement began in January 2021. It is the largest free-trade area by number of participating countries, and its promise is straightforward: cut tariffs on goods and build common rules for services and investment. The work that determines whether that promise is real happens in tariff schedules and rules of origin — technical documents that decide, product by product, whether a shipment crosses a border duty-free.</p>

<h2>What the agreement actually does</h2>
<p>Members commit to removing tariffs on roughly 90 percent of tariff lines over a phased period, with sensitive and excluded products listed separately. Each country files a schedule of concessions: the products, the base rate and the year each tariff step disappears. There is no single continental tariff cut; there are dozens of overlapping schedules. A trader in one country exporting to another needs to know the importing country's schedule for the specific product code.</p>

<h2>Rules of origin are where deals die</h2>
<p>A tariff concession only applies to goods that "originate" in a member state. Origin rules define how much of a product must be made locally, or how much transformation is required, before it qualifies. Textiles, for example, may need fabric woven in the region, not imported cut cloth. The agreement sets product-specific rules and a general rule requiring substantial transformation.</p>
<p>This is where practical friction lives. A trader who assembles imported components into a final product may be surprised to find the product does not qualify. Documentation requirements add cost, and customs officials need training to apply rules consistently. When verification differs across borders, goods sit at checkpoints.</p>

<h2>The non-tariff wall</h2>
<p>Even a tariff-free shipment can fail on non-tariff barriers: product standards, sanitary certificates, customs valuation disputes and road infrastructure. The agreement includes protocols on these areas, but implementation depends on national agencies and border posts. Ports and one-stop border posts that link systems reduce delay; paper-based processes multiply it.</p>

<h2>What to watch</h2>
<ul>
<li>Ratification and implementation of protocols on digital trade, investment and competition, which shape services trade.</li>
<li>National customs guidance and origin self-certification schemes that lower documentation costs.</li>
<li>Overlapping regional membership: SADC, EAC and COMESA rules still apply, and exporters can choose the most favourable route.</li>
<li>Dispute settlement activity, the clearest signal that rules are being enforced rather than just published.</li>
</ul>

<h2>Sources</h2>
<ul>
<li>African Union, AfCFTA agreement text and protocols, au.int.</li>
<li>AfCFTA Secretariat, tariff schedules and rules of origin resources, afcfta.au.int.</li>
<li>UN Economic Commission for Africa, implementation analyses, uneca.org.</li>
</ul>
`,
  },
];

function plainText(html) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

(async () => {
  const category = await prisma.category.findUnique({ where: { slug: "explainers" } });
  if (!category) throw new Error("explainers category missing");
  const author =
    (await prisma.author.findFirst({ where: { slug: "amina-wanjiku" } })) ||
    (await prisma.author.findFirst());
  if (!author) throw new Error("no author");

  let created = 0;
  let updated = 0;
  for (const a of ARTICLES) {
    const text = plainText(a.body);
    const words = text.split(/\s+/).length;
    const data = {
      title: a.title,
      slug: a.slug,
      subtitle: a.subtitle,
      excerpt: a.excerpt,
      body: a.body.trim(),
      authorId: author.id,
      categoryId: category.id,
      editorialStatus: "PUBLISHED",
      contentType: "EXPLAINER",
      audienceScope: "INTERNATIONAL",
      targetCountriesJson: "[]",
      targetRegionsJson: "[]",
      targetCitiesJson: "[]",
      localeLabel: "International",
      readingTimeMinutes: Math.max(3, Math.round(words / 220)),
      isFiction: false,
      isSyndicated: false,
      aiAssisted: false,
      medicalDisclaimerRequired: false,
      factCheckStatus: "NOT_REQUIRED",
      claimRisk: "NONE",
      seoTitle: a.title.slice(0, 60),
      seoDescription: a.excerpt.slice(0, 155),
      featuredImageUrl: IMG(a.title),
      featuredImageAlt: a.title,
      searchText: `${a.title} ${text}`.toLowerCase(),
      publishedAt: new Date(Date.now() - a.daysAgo * 86400000),
    };
    const existing = await prisma.article.findUnique({ where: { slug: a.slug } });
    if (existing) {
      await prisma.article.update({ where: { slug: a.slug }, data });
      updated += 1;
    } else {
      await prisma.article.create({ data });
      created += 1;
    }
  }
  console.log(`explainers seeded: created=${created} updated=${updated}`);
})()
  .catch((e) => {
    console.error(e.message || e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
