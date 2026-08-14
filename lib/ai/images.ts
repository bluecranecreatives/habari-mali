import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getEnabledByDriver, getPrimaryIntegration } from "@/lib/integrations/store";

export type ImageMode = "ai" | "opensource" | "none";

export type CampaignImageResult = {
  url: string | null;
  source: string;
  credit: string | null;
  prompt: string;
};

function placeholderDataUrl(prompt: string) {
  const label = prompt.slice(0, 48).replace(/[<>&]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0f766e"/><stop offset="1" stop-color="#134e4a"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <text x="60" y="300" fill="#f8f5f0" font-family="Georgia, serif" font-size="42">Habari Mali</text>
  <text x="60" y="360" fill="#d9f3ef" font-family="system-ui,sans-serif" font-size="24">${label}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function saveRemoteImage(url: string, basename: string) {
  const res = await fetch(url);
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  const dir = path.join(process.cwd(), "public", "uploads", "campaigns");
  await mkdir(dir, { recursive: true });
  const filename = `${Date.now()}-${basename.replace(/[^a-z0-9._-]/gi, "_")}.jpg`;
  const full = path.join(dir, filename);
  await writeFile(full, buf);
  return `/uploads/campaigns/${filename}`;
}

async function generateOpenAIImage(prompt: string, apiKey: string) {
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "dall-e-3",
      prompt: `${prompt}. Editorial property and business news style, no text, no logos, photorealistic.`,
      size: "1024x1024",
      n: 1,
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { data?: { url?: string }[] };
  const remote = data.data?.[0]?.url;
  if (!remote) return null;
  const local = await saveRemoteImage(remote, "ai");
  return local || remote;
}

async function fetchUnsplash(prompt: string, accessKey: string) {
  const q = encodeURIComponent(prompt.split(/[,.]/)[0]?.slice(0, 80) || "property investment");
  const res = await fetch(
    `https://api.unsplash.com/search/photos?query=${q}&per_page=1&orientation=landscape`,
    { headers: { Authorization: `Client-ID ${accessKey}` } },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as {
    results?: {
      urls?: { regular?: string };
      user?: { name?: string; links?: { html?: string } };
      links?: { html?: string };
    }[];
  };
  const photo = data.results?.[0];
  if (!photo?.urls?.regular) return null;
  const local = await saveRemoteImage(photo.urls.regular, "unsplash");
  const credit = photo.user?.name
    ? `Photo by ${photo.user.name} on Unsplash`
    : "Unsplash";
  return { url: local || photo.urls.regular, credit };
}

async function fetchPexels(prompt: string, apiKey: string) {
  const q = encodeURIComponent(prompt.split(/[,.]/)[0]?.slice(0, 80) || "property investment");
  const res = await fetch(`https://api.pexels.com/v1/search?query=${q}&per_page=1`, {
    headers: { Authorization: apiKey },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    photos?: { src?: { large?: string }; photographer?: string; url?: string }[];
  };
  const photo = data.photos?.[0];
  if (!photo?.src?.large) return null;
  const local = await saveRemoteImage(photo.src.large, "pexels");
  return {
    url: local || photo.src.large,
    credit: photo.photographer ? `Photo by ${photo.photographer} on Pexels` : "Pexels",
  };
}

export async function resolveCampaignImage(
  prompt: string,
  mode: ImageMode,
): Promise<CampaignImageResult> {
  if (mode === "none") {
    return { url: null, source: "none", credit: null, prompt };
  }

  if (mode === "ai") {
    const openai =
      (await getEnabledByDriver("ai", "openai")) || (await getPrimaryIntegration("ai"));
    const key =
      (openai?.driver === "openai" ? openai.secrets.apiKey : "") ||
      process.env.OPENAI_API_KEY ||
      "";
    if (key) {
      try {
        const url = await generateOpenAIImage(prompt, key);
        if (url) return { url, source: "openai-dalle", credit: "AI-generated (DALL·E)", prompt };
      } catch {
        // fall through to opensource
      }
    }
  }

  // opensource (also fallback from AI)
  const unsplash =
    (await getEnabledByDriver("other", "unsplash")) ||
    (await getEnabledByDriver("storage", "unsplash"));
  const unsplashKey =
    unsplash?.secrets.apiKey ||
    unsplash?.config.accessKey ||
    process.env.UNSPLASH_ACCESS_KEY ||
    "";
  if (unsplashKey) {
    try {
      const shot = await fetchUnsplash(prompt, unsplashKey);
      if (shot) return { url: shot.url, source: "unsplash", credit: shot.credit, prompt };
    } catch {
      // continue
    }
  }

  const pexels = await getEnabledByDriver("other", "pexels");
  const pexelsKey = pexels?.secrets.apiKey || process.env.PEXELS_API_KEY || "";
  if (pexelsKey) {
    try {
      const shot = await fetchPexels(prompt, pexelsKey);
      if (shot) return { url: shot.url, source: "pexels", credit: shot.credit, prompt };
    } catch {
      // continue
    }
  }

  return {
    url: placeholderDataUrl(prompt),
    source: "placeholder",
    credit: "Habari Mali placeholder (add Unsplash/Pexels/OpenAI for real images)",
    prompt,
  };
}
