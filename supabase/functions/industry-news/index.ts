// Supabase Edge Function: supabase/functions/industry-news/index.ts
// V-CONTROL ELECTRIC — Live Sector Wire (70/30 Pumps & Electrical) + Global Radar (AI + Trump & Musk)
// Deploy with: supabase functions deploy industry-news --no-verify-jwt

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};

type NewsCategory = "pumps" | "expos" | "policy" | "products" | "ai" | "global_tm";

interface NewsItem {
  id: string;
  title: string;
  link: string;
  source: string;
  pubDate: string;
  category: NewsCategory;
  categoryLabel: string;
}

const FEEDS: Array<{
  category: NewsCategory;
  label: string;
  query: string;
  edition: "IN" | "US";
}> = [
  // SECTOR WIRE (India Electrical, Water Pumps & Motor Starters)
  {
    category: "pumps",
    label: "Pumps & Starters",
    edition: "IN",
    query:
      '("submersible pump" OR "water pump" OR "borewell pump" OR "motor starter" OR "pump controller" OR "dry run protection" OR "agricultural pump") India',
  },
  {
    category: "pumps",
    label: "Pumps & Starters",
    edition: "IN",
    query:
      '("CRI pumps" OR "Texmo" OR "Kirloskar pump" OR "Crompton pump" OR "Shakti Pumps" OR "Lubi pump" OR "control panel" OR "DOL starter" OR "star delta starter") India',
  },
  {
    category: "expos",
    label: "Exhibitions",
    edition: "IN",
    query:
      '("pump exhibition" OR "water expo" OR "electrical exhibition" OR "electric motor expo" OR "ELECRAMA" OR "HITEX" OR "BIEC") (Hyderabad OR Bengaluru OR Pune OR Mumbai OR Karnataka OR India)',
  },
  {
    category: "policy",
    label: "Govt Policies",
    edition: "IN",
    query:
      '("PM-KUSUM" OR "PM KUSUM" OR "solar water pump subsidy" OR "BEE star rating pump" OR "MNRE solar pump" OR "BIS motor" OR "agriculture power subsidy") India',
  },
  {
    category: "products",
    label: "New Products",
    edition: "IN",
    query:
      '("new submersible pump" OR "new motor starter" OR "smart pump controller" OR "IoT motor starter" OR "BLDC water pump" OR "GSM motor starter" OR "switchgear launch") India',
  },
  // GLOBAL RADAR (AI Developments + Trump & Elon Musk Global Policy/Business/Products)
  {
    category: "ai",
    label: "AI Updates",
    edition: "US",
    query:
      '("artificial intelligence" OR "AI model" OR "AI agent" OR "Gemini" OR "OpenAI" OR "Claude" OR "NVIDIA AI" OR "xAI" OR "AI launch") (launch OR breakthrough OR release OR update OR chip)',
  },
  {
    category: "global_tm",
    label: "Trump & Musk",
    edition: "US",
    query:
      '("Donald Trump" OR "President Trump" OR "Elon Musk") (tariff OR trade OR policy OR economy OR Tesla OR SpaceX OR Starlink OR xAI OR energy OR manufacturing OR product OR global)',
  },
];

// Sector Wire filter: block EV cars/scooters, stock tips, sports & entertainment
const SECTOR_NOISE_REGEX =
  /\b(electric car|electric suv|electric scooter|ev car|ev scooter|tesla|ola electric|ather|tata motors|mahindra ev|share price|stock price|multibagger|buy rating|target price|ipo|q[1-4] results|dividend|cricket|ipl|bollywood|movie|actor)\b/i;

const SECTOR_ALLOW_REGEX =
  /\b(water pump|submersible|borewell|motor starter|pump controller|dry run|pm-kusum|pm kusum|solar pump|control panel|switchgear|agricultural pump|induction motor|vfd)\b/i;

// Global Radar filter: block celebrity gossip, sports, or entertainment noise
const GLOBAL_NOISE_REGEX =
  /\b(bollywood|cricket|ipl|horoscope|celebrity gossip|dating|divorce|red carpet|box office|reality tv)\b/i;

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function makeItemId(category: NewsCategory, title: string): string {
  const bytes = new TextEncoder().encode(title.slice(0, 64));
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619);
  }
  return `${category}_${(h >>> 0).toString(36)}`;
}

function parseRssItems(
  xml: string,
  category: NewsCategory,
  categoryLabel: string
): NewsItem[] {
  const items: NewsItem[] = [];
  const isGlobal = category === "ai" || category === "global_tm";
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);
  for (const m of itemMatches) {
    const block = m[1] || "";
    const titleRaw = (block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "").trim();
    const linkRaw = (block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || "").trim();
    const pubDateRaw = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] || "").trim();
    const sourceRaw = (block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] || "").trim();

    let title = decodeXmlEntities(titleRaw);
    const source = decodeXmlEntities(sourceRaw) || "Industry Wire";
    const link = decodeXmlEntities(linkRaw);

    if (source && title.endsWith(` - ${source}`)) {
      title = title.slice(0, -(source.length + 3)).trim();
    }
    if (!title || !link || !/^https?:\/\//i.test(link)) continue;

    if (isGlobal) {
      if (GLOBAL_NOISE_REGEX.test(title)) continue;
    } else {
      if (SECTOR_NOISE_REGEX.test(title) && !SECTOR_ALLOW_REGEX.test(title)) continue;
    }

    const parsedMs = pubDateRaw ? Date.parse(pubDateRaw) : NaN;
    const isoDate = Number.isNaN(parsedMs) ? new Date().toISOString() : new Date(parsedMs).toISOString();
    items.push({
      id: makeItemId(category, title),
      title,
      link,
      source,
      pubDate: isoDate,
      category,
      categoryLabel,
    });
  }
  return items;
}

async function fetchFeed(feed: (typeof FEEDS)[number]): Promise<NewsItem[]> {
  const editionParams = feed.edition === "US" ? "hl=en-US&gl=US&ceid=US:en" : "hl=en-IN&gl=IN&ceid=IN:en";
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(feed.query)}&${editionParams}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; VControlElectricNewsBot/2.0)",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRssItems(xml, feed.category, feed.label);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const results = await Promise.all(FEEDS.map((f) => fetchFeed(f)));
    const buckets: Record<NewsCategory, NewsItem[]> = {
      pumps: [],
      expos: [],
      policy: [],
      products: [],
      ai: [],
      global_tm: [],
    };

    const seen = new Set<string>();
    for (const list of results) {
      for (const item of list) {
        const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 64);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        buckets[item.category].push(item);
      }
    }

    (["pumps", "expos", "policy", "products", "ai", "global_tm"] as const).forEach((k) => {
      buckets[k].sort((a, b) => b.pubDate.localeCompare(a.pubDate));
    });

    // Sector Wire: Strict 70/30 Mix (14 Pumps & Starters + 2 Expos + 2 Policy + 2 New Products)
    const mixPumps = buckets.pumps.slice(0, 14);
    const mixExpos = buckets.expos.slice(0, 2);
    const mixPolicy = buckets.policy.slice(0, 2);
    const mixProducts = buckets.products.slice(0, 2);

    const mixedIds = new Set<string>();
    const mixed: NewsItem[] = [];
    const sidePool = [...mixExpos, ...mixPolicy, ...mixProducts];
    let pIdx = 0;
    let sIdx = 0;
    while (pIdx < mixPumps.length || sIdx < sidePool.length) {
      for (let k = 0; k < 2 && pIdx < mixPumps.length; k++) {
        const it = mixPumps[pIdx++];
        if (!mixedIds.has(it.id)) {
          mixedIds.add(it.id);
          mixed.push(it);
        }
      }
      if (sIdx < sidePool.length) {
        const it = sidePool[sIdx++];
        if (!mixedIds.has(it.id)) {
          mixedIds.add(it.id);
          mixed.push(it);
        }
      }
    }

    // Global Radar: 50/50 interleaved AI Updates + Trump & Musk Global Policy/Business
    const gAi = buckets.ai.slice(0, 10);
    const gTm = buckets.global_tm.slice(0, 10);
    const globalMixed: NewsItem[] = [];
    const gSeen = new Set<string>();
    const gMax = Math.max(gAi.length, gTm.length);
    for (let i = 0; i < gMax; i++) {
      if (i < gAi.length && !gSeen.has(gAi[i].id)) {
        gSeen.add(gAi[i].id);
        globalMixed.push(gAi[i]);
      }
      if (i < gTm.length && !gSeen.has(gTm[i].id)) {
        gSeen.add(gTm[i].id);
        globalMixed.push(gTm[i]);
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        fetchedAt: new Date().toISOString(),
        mixRatio: {
          pumpsPct: mixed.length ? Math.round((mixPumps.length / mixed.length) * 100) : 70,
          otherPct: mixed.length ? Math.round(((mixed.length - mixPumps.length) / mixed.length) * 100) : 30,
        },
        mixed,
        globalMixed,
        byCategory: {
          pumps: buckets.pumps.slice(0, 20),
          expos: buckets.expos.slice(0, 10),
          policy: buckets.policy.slice(0, 10),
          products: buckets.products.slice(0, 10),
          ai: buckets.ai.slice(0, 16),
          global_tm: buckets.global_tm.slice(0, 16),
        },
      }),
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err?.message || err || "News fetch failed") }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
});
