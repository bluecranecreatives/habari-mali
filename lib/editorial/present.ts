/**
 * Strip chatbot briefing scaffolding so articles read like a newsroom.
 * Safe to run on render and when saving drafts.
 */
const TEMPLATE_H2 =
  /<h2[^>]*>\s*(what happened|why it matters|context|what to watch(?: next)?|the bottom line|key takeaways)\s*<\/h2>/gi;

const NOISE_P =
  /<p[^>]*>[\s\S]*?(fair-?dealing|fair use|not a copy of the source|not investment advice|original editorial synthesis|habari mali briefing is original|do not scrape|under common-law|before anyone acts on them|habari mali is following this as a property|return here for related habari mali|this briefing is news[\s\S]{0,40}not investment|informational only)[\s\S]*?<\/p>/gi;

const NOISE_UL =
  /<ul[^>]*>[\s\S]*?(official statements|peer-reviewed|not investment advice|follow-up documents|corrected figures)[\s\S]*?<\/ul>/gi;

export function presentArticleHtml(html: string) {
  if (!html) return "";
  let out = html;
  out = out.replace(TEMPLATE_H2, "");
  out = out.replace(/<strong>\s*what happened\.?\s*<\/strong>\s*/gi, "");
  out = out.replace(/<p[^>]*class="fiction-hook"[^>]*>[\s\S]*?<\/p>/gi, "");
  out = out.replace(/<strong>\s*(cold open|don’t stop here|don't stop here)\.?\s*<\/strong>\s*/gi, "");
  out = out.replace(NOISE_P, "");
  out = out.replace(NOISE_UL, "");
  out = out.replace(
    /Invented story[^.]*?(not news|not investment advice)[^.]*\.\s*/gi,
    "",
  );
  out = out.replace(/\s*—\s*then return here for related Habari Mali analysis and explainers\.?/gi, ".");
  out = out.replace(/Read the full original story on\s+/gi, "Source: ");
  out = out.replace(/Read full original on\s+/gi, "Source: ");
  out = out.replace(/(<p[^>]*>)\s+/g, "$1");
  out = out.replace(/<p[^>]*>\s*<\/p>/gi, "");
  out = out.replace(/\n{3,}/g, "\n\n");
  return out.trim();
}

export function presentDek(text: string | null | undefined) {
  if (!text) return "";
  return text
    .replace(/Habari Mali briefing:\s*/gi, "")
    .replace(/what happened, why it matters, and what to watch next\.?/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}
