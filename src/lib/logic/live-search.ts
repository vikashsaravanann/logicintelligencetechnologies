import "server-only";

/**
 * Live information for Logic Super Intelligence, from free public sources that
 * need no API key (the same approach as the Telegram relay's headlines.py):
 *   news ......... Google News RSS (India edition)       tech ...... Hacker News (Algolia)
 *   weather ...... Open-Meteo forecast + geocoding        aqi ....... Open-Meteo air quality
 *   fx ........... open.er-api.com                        crypto .... CoinGecko
 *   markets ...... Yahoo Finance (indices, stocks)        metals .... gold / silver futures → ₹
 *   pincode ...... India Post (api.postalpincode.in)      ifsc ...... Razorpay IFSC directory
 *   define ....... dictionaryapi.dev                      quake ..... USGS earthquakes
 *   wiki ......... Wikipedia summaries                    clock ..... world time (built in)
 * Results go to the main model as "LIVE RESULTS", so replies keep the normal
 * style and streaming. Every fetch has a short timeout; on failure the reply
 * says live data could not be fetched rather than guessing.
 */

export type LiveNeed =
  | "news" | "weather" | "aqi" | "fx" | "crypto" | "markets" | "metals"
  | "pincode" | "ifsc" | "define" | "quake" | "tech" | "wiki" | "clock";

const UA = { "User-Agent": "Mozilla/5.0 (compatible; LogicSuperIntelligence/1.0; +https://www.logicintelligencetechnologies.in)" };
const IST = "Asia/Kolkata";

const COMPANY_TOPIC = /\b(lit|logic intelligence|logic voice|groundline|campus drivers|csc circle|your (service|price|plan)s?|consultation|quotation|invoice|ticket|my (project|booking|payment|order))\b/i;
const PINCODE = /\b(pin ?code|postal code|post office)\b.*\b\d{6}\b|\b\d{6}\b.*\b(pin ?code|post office|which (area|place|district))\b/i;
const IFSC = /\b[A-Z]{4}0[A-Z0-9]{6}\b/i;
const DEFINE = /\b(meaning of|define|definition of|synonyms? (of|for)|what does the word)\b/i;
const AQI = /\b(air quality|aqi|pollution level|pm ?2\.?5|smog)\b/i;
const WEATHER = /\b(weather|forecast|temperature|rain(ing|fall)?|humidity|hot today|cold today|monsoon|cyclone|sunrise|sunset)\b/i;
const FX = /\b(exchange rate|usd to inr|inr to usd|dollar rate|rupee (rate|value|against)|euro to inr|inr to (eur|gbp|aed)|(aed|gbp|eur|sgd|usd|sar|cad|aud) (to|in) (inr|rupees?)|forex rate)\b/i;
const CRYPTO = /\b(bitcoin|btc|ethereum|eth|crypto(currency)? price|solana|dogecoin|xrp)\b/i;
const METALS = /\b(gold|silver) (rate|price)|price of (gold|silver)\b/i;
const MARKETS = /\b(sensex|nifty|bank nifty|stock market|share price|stock price|market today|nasdaq|dow jones|s&p 500|shares? of)\b/i;
const QUAKE = /\b(earthquake|quake|tremor|seismic)\b/i;
const TECH = /\b(tech news|hacker news|technology news|ai news|startup news)\b/i;
const CLOCK = /\b(what time is it in|time (now )?in|current time in|time zone of)\b/i;
const NEWS = /\b(news|latest|headline|breaking|current(ly)?|right now|today|this (week|month)|live|score|match|election|result|released?|launch(ed)?|trending|who won|happening|update[sd]?|announce[sd]?|guidelines?|new rules?|petrol|diesel)\b/i;
const WIKI = /\b(who (is|was)|tell me about|history of|biography of|wikipedia|what is the capital of|founded|population of)\b/i;

/** Which live source a question needs, or null. Questions about the company use company knowledge instead. */
export function liveNeed(question: string): LiveNeed | null {
  const q = question.trim();
  if (q.length < 4 || COMPANY_TOPIC.test(q)) return null;
  if (PINCODE.test(q)) return "pincode";
  if (IFSC.test(q) && /\bifsc|bank|branch\b/i.test(q)) return "ifsc";
  if (DEFINE.test(q)) return "define";
  if (AQI.test(q)) return "aqi";
  if (WEATHER.test(q)) return "weather";
  if (FX.test(q)) return "fx";
  if (CRYPTO.test(q)) return "crypto";
  if (METALS.test(q)) return "metals";
  if (MARKETS.test(q)) return "markets";
  if (QUAKE.test(q)) return "quake";
  if (TECH.test(q)) return "tech";
  if (CLOCK.test(q)) return "clock";
  if (NEWS.test(q)) return "news";
  if (WIKI.test(q)) return "wiki";
  return null;
}

async function get(url: string, timeoutMs = 7000): Promise<Response | null> {
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

const istTime = (d: Date) => d.toLocaleString("en-IN", { timeZone: IST, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

/** Search words from a question: drop filler so Google News gets the topic. */
function searchTerms(question: string): string {
  return question
    .replace(/[?!.,]/g, " ")
    .replace(/\b(in|on|for|of|what('?s| is| are)?|tell me|give me|show me|can you|could you|please|the|about|latest|current|news|updates?|today'?s?|right now|in detail|for me|any|is there|are there)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

async function news(question: string): Promise<string | null> {
  const terms = searchTerms(question) || question.slice(0, 120);
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${terms} when:3d`)}&hl=en-IN&gl=IN&ceid=IN:en`;
  const res = await get(url);
  if (!res) return null;
  const xml = await res.text();
  const items: { title: string; source: string; when: Date; link: string }[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = m[1];
    const pick = (tag: string) => decode(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");
    let title = pick("title");
    const source = pick("source");
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    const when = new Date(pick("pubDate"));
    if (!title || Number.isNaN(when.getTime())) continue;
    items.push({ title, source, when, link: pick("link") });
  }
  if (!items.length) return null;
  const seen = new Set<string>();
  const top = items
    .sort((a, b) => b.when.getTime() - a.when.getTime())
    .filter((h) => {
      const k = h.title.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").slice(0, 8).join(" ");
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 6);
  return [
    `Google News search for "${terms}" (last 3 days, newest first; times in IST):`,
    ...top.map((h) => `- ${h.title} — ${h.source || "news"}, ${istTime(h.when)} (${h.link})`),
  ].join("\n");
}

const WMO: Record<number, string> = {
  0: "clear sky", 1: "mainly clear", 2: "partly cloudy", 3: "overcast", 45: "fog", 48: "fog", 51: "light drizzle", 53: "drizzle", 55: "heavy drizzle",
  61: "light rain", 63: "rain", 65: "heavy rain", 71: "light snow", 73: "snow", 75: "heavy snow", 80: "rain showers", 81: "rain showers", 82: "heavy showers",
  95: "thunderstorm", 96: "thunderstorm with hail", 99: "thunderstorm with hail",
};

type Place = { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone?: string };

function placeIn(question: string, fallback = "Coimbatore"): string {
  return (
    question.match(/\b(?:in|at|for|of)\s+([A-Za-z][A-Za-z .'-]{1,40}?)(?:\s+(?:today|tomorrow|now|this|right|on|weather|forecast|city)\b|[?.!,]|$)/i)?.[1]?.trim() ?? fallback
  );
}

async function geocode(place: string): Promise<Place | undefined> {
  const geo = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=en&format=json`);
  return geo ? ((await geo.json()) as { results?: Place[] }).results?.[0] : undefined;
}

const placeName = (g: Place) => [g.name, g.admin1, g.country].filter(Boolean).join(", ");

async function weather(question: string): Promise<string | null> {
  const g = await geocode(placeIn(question));
  if (!g) return null;
  const fc = await get(
    `https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=Asia%2FKolkata&forecast_days=3`,
  );
  if (!fc) return null;
  const w = (await fc.json()) as {
    current?: { temperature_2m: number; relative_humidity_2m: number; apparent_temperature: number; weather_code: number; wind_speed_10m: number; time: string };
    daily?: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[]; sunrise?: string[]; sunset?: string[] };
  };
  if (!w.current || !w.daily) return null;
  const c = w.current;
  return [
    `Weather for ${placeName(g)} (Open-Meteo, https://open-meteo.com):`,
    `- Now (${c.time.replace("T", " ")} IST): ${Math.round(c.temperature_2m)}°C, feels like ${Math.round(c.apparent_temperature)}°C, ${WMO[c.weather_code] ?? "mixed"}, humidity ${c.relative_humidity_2m}%, wind ${Math.round(c.wind_speed_10m)} km/h`,
    ...w.daily.time.map(
      (d, i) =>
        `- ${new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}: ${Math.round(w.daily!.temperature_2m_min[i])}–${Math.round(w.daily!.temperature_2m_max[i])}°C, ${WMO[w.daily!.weather_code[i]] ?? "mixed"}, rain chance ${w.daily!.precipitation_probability_max[i] ?? 0}%${w.daily!.sunrise?.[i] ? `, sunrise ${w.daily!.sunrise[i].slice(11)}, sunset ${w.daily!.sunset?.[i]?.slice(11)}` : ""}`,
    ),
  ].join("\n");
}

async function fx(): Promise<string | null> {
  const res = await get("https://open.er-api.com/v6/latest/USD");
  if (!res) return null;
  const j = (await res.json()) as { rates?: Record<string, number>; time_last_update_utc?: string };
  const r = j.rates;
  if (!r?.INR) return null;
  const inr = (code: string) => (r[code] ? (r.INR / r[code]).toFixed(2) : null);
  return [
    `Exchange rates (open.er-api.com, updated ${j.time_last_update_utc ?? "today"}; reference rates, banks add a margin):`,
    ...["USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD", "SAR", "JPY"].map((c) => (inr(c) ? `- 1 ${c} = ₹${inr(c)}` : "")).filter(Boolean),
  ].join("\n");
}

async function crypto(): Promise<string | null> {
  const res = await get("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,ripple,dogecoin&vs_currencies=inr,usd&include_24hr_change=true");
  if (!res) return null;
  const j = (await res.json()) as Record<string, { inr: number; usd: number; inr_24h_change?: number }>;
  const names: Record<string, string> = { bitcoin: "Bitcoin", ethereum: "Ethereum", solana: "Solana", ripple: "XRP", dogecoin: "Dogecoin" };
  const lines = Object.entries(names)
    .filter(([id]) => j[id])
    .map(([id, n]) => `- ${n}: ₹${j[id].inr.toLocaleString("en-IN")} ($${j[id].usd.toLocaleString("en-US")}), 24 h ${j[id].inr_24h_change?.toFixed(2) ?? "?"}%`);
  return lines.length ? [`Crypto prices (CoinGecko, ${istTime(new Date())} IST):`, ...lines].join("\n") : null;
}

async function aqi(question: string): Promise<string | null> {
  const g = await geocode(placeIn(question));
  if (!g) return null;
  const res = await get(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${g.latitude}&longitude=${g.longitude}&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&timezone=Asia%2FKolkata`);
  if (!res) return null;
  const c = ((await res.json()) as { current?: { time: string; us_aqi: number; pm2_5: number; pm10: number; ozone: number; nitrogen_dioxide: number } }).current;
  if (!c) return null;
  const band = c.us_aqi <= 50 ? "Good" : c.us_aqi <= 100 ? "Moderate" : c.us_aqi <= 150 ? "Unhealthy for sensitive groups" : c.us_aqi <= 200 ? "Unhealthy" : c.us_aqi <= 300 ? "Very unhealthy" : "Hazardous";
  return `Air quality for ${placeName(g)} at ${c.time.replace("T", " ")} IST (Open-Meteo / CAMS): US AQI ${c.us_aqi} (${band}); PM2.5 ${c.pm2_5} µg/m³, PM10 ${c.pm10} µg/m³, ozone ${c.ozone} µg/m³, NO₂ ${c.nitrogen_dioxide} µg/m³.`;
}

type YahooMeta = { symbol: string; shortName?: string; longName?: string; currency?: string; regularMarketPrice: number; chartPreviousClose?: number; previousClose?: number; regularMarketTime?: number; exchangeName?: string };

async function yahooQuote(symbol: string): Promise<YahooMeta | null> {
  const res = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`);
  if (!res) return null;
  const meta = ((await res.json()) as { chart?: { result?: { meta: YahooMeta }[] } }).chart?.result?.[0]?.meta;
  return meta?.regularMarketPrice ? meta : null;
}

function quoteLine(m: YahooMeta, label?: string): string {
  const prev = m.chartPreviousClose ?? m.previousClose;
  const ch = prev ? ((m.regularMarketPrice - prev) / prev) * 100 : null;
  const cur = label ? "" : m.currency === "INR" ? "₹" : m.currency === "USD" ? "$" : `${m.currency ?? ""} `;
  const when = m.regularMarketTime ? istTime(new Date(m.regularMarketTime * 1000)) : "latest";
  return `- ${label ?? m.longName ?? m.shortName ?? m.symbol}: ${cur}${m.regularMarketPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}${label ? " points" : ""}${ch === null ? "" : ` (${ch >= 0 ? "+" : ""}${ch.toFixed(2)}% vs previous close)`}, ${when} IST`;
}

async function markets(question: string): Promise<string | null> {
  const lines: string[] = [];
  const named = question.match(/\b(?:share price of|stock price of|shares? of|price of)\s+([A-Za-z0-9 &.-]{2,40}?)(?:\s+(?:today|now|share|stock)\b|[?.!,]|$)/i)?.[1]
    ?? question.match(/\b([A-Za-z][A-Za-z0-9 &.-]{1,30}?)\s+(?:share|stock) price\b/i)?.[1];
  if (named) {
    const s = await get(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(named)}&quotesCount=3&newsCount=0`);
    const quotes = s ? ((await s.json()) as { quotes?: { symbol: string; exchange?: string; quoteType?: string }[] }).quotes ?? [] : [];
    const pick = quotes.find((q) => q.quoteType === "EQUITY" && /^(NSI|BSE)$/.test(q.exchange ?? "")) ?? quotes.find((q) => q.quoteType === "EQUITY");
    const m = pick ? await yahooQuote(pick.symbol) : null;
    if (m) lines.push(quoteLine(m));
  }
  const idx: [string, string][] = [["^NSEI", "Nifty 50"], ["^BSESN", "Sensex"], ["^NSEBANK", "Nifty Bank"]];
  if (/nasdaq|dow|s&p|us market|wall street/i.test(question)) idx.push(["^IXIC", "Nasdaq Composite"], ["^DJI", "Dow Jones"], ["^GSPC", "S&P 500"]);
  const metas = await Promise.all(idx.map(([sym]) => yahooQuote(sym)));
  metas.forEach((m, i) => m && lines.push(quoteLine(m, idx[i][1])));
  return lines.length ? ["Market prices (Yahoo Finance, may be delayed up to 15 minutes; not investment advice):", ...lines].join("\n") : null;
}

async function metals(): Promise<string | null> {
  const [gold, silver, usd] = await Promise.all([yahooQuote("GC=F"), yahooQuote("SI=F"), yahooQuote("INR=X")]);
  if (!gold || !usd) return null;
  const perGram = (usdPerOz: number) => (usdPerOz * usd.regularMarketPrice) / 31.1035;
  const lines = [
    `International gold and silver prices (COMEX futures via Yahoo Finance, USD/INR ${usd.regularMarketPrice.toFixed(2)}):`,
    `- Gold: $${gold.regularMarketPrice.toFixed(2)}/oz ≈ ₹${Math.round(perGram(gold.regularMarketPrice) * 10).toLocaleString("en-IN")} per 10 g (24K, before Indian import duty and 3% GST)`,
  ];
  if (silver) lines.push(`- Silver: $${silver.regularMarketPrice.toFixed(2)}/oz ≈ ₹${Math.round(perGram(silver.regularMarketPrice) * 1000).toLocaleString("en-IN")} per kg (before duty and GST)`);
  lines.push("Note: Indian retail jewellery rates are higher (duty, GST, making charges) and differ by city.");
  return lines.join("\n");
}

async function pincode(question: string): Promise<string | null> {
  const pin = question.match(/\b(\d{6})\b/)?.[1];
  if (!pin) return null;
  const res = await get(`https://api.postalpincode.in/pincode/${pin}`);
  if (!res) return null;
  const j = (await res.json()) as { Status: string; PostOffice?: { Name: string; BranchType: string; District: string; State: string; Block?: string }[] }[];
  const offices = j[0]?.PostOffice;
  if (!offices?.length) return `India Post: no post office found for PIN ${pin}.`;
  return [`PIN code ${pin} (India Post): ${offices[0].District} district, ${offices[0].State}. Post offices:`, ...offices.slice(0, 8).map((o) => `- ${o.Name} (${o.BranchType})`)].join("\n");
}

async function ifsc(question: string): Promise<string | null> {
  const code = question.match(IFSC)?.[0]?.toUpperCase();
  if (!code) return null;
  const res = await get(`https://ifsc.razorpay.com/${code}`);
  if (!res) return `IFSC ${code} was not found in the Razorpay IFSC directory.`;
  const b = (await res.json()) as { BANK: string; BRANCH: string; ADDRESS: string; CITY: string; DISTRICT: string; STATE: string; MICR?: string; UPI?: boolean; NEFT?: boolean; RTGS?: boolean; IMPS?: boolean };
  const modes = (["NEFT", "RTGS", "IMPS", "UPI"] as const).filter((k) => b[k]).join(", ");
  return `IFSC ${code} (Razorpay IFSC directory): ${b.BANK}, ${b.BRANCH} branch, ${b.ADDRESS}, ${b.CITY}, ${b.STATE}.${b.MICR ? ` MICR ${b.MICR}.` : ""}${modes ? ` Supports ${modes}.` : ""}`;
}

async function define(question: string): Promise<string | null> {
  const word = question.match(/\b(?:meaning of|define|definition of|synonyms? (?:of|for)|what does the word)\s+["']?([A-Za-z-]{2,30})/i)?.[1];
  if (!word) return null;
  const res = await get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`);
  if (!res) return null;
  const e = ((await res.json()) as { word: string; phonetic?: string; meanings: { partOfSpeech: string; definitions: { definition: string; example?: string }[]; synonyms?: string[] }[] }[])[0];
  if (!e) return null;
  return [
    `Dictionary entry for "${e.word}"${e.phonetic ? ` ${e.phonetic}` : ""} (dictionaryapi.dev / Wiktionary):`,
    ...e.meanings.slice(0, 3).map((m) => `- ${m.partOfSpeech}: ${m.definitions[0]?.definition}${m.definitions[0]?.example ? ` e.g. "${m.definitions[0].example}"` : ""}${m.synonyms?.length ? ` Synonyms: ${m.synonyms.slice(0, 5).join(", ")}.` : ""}`),
  ].join("\n");
}

async function quake(): Promise<string | null> {
  const res = await get("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson");
  if (!res) return null;
  const feats = ((await res.json()) as { features?: { properties: { mag: number; place: string; time: number; tsunami: number } }[] }).features ?? [];
  if (!feats.length) return "USGS: no earthquakes of magnitude 4.5 or more in the past week.";
  const top = [...feats].sort((a, b) => b.properties.time - a.properties.time).slice(0, 6);
  const near = feats.filter((f) => /india|nepal|pakistan|bangladesh|myanmar|sri lanka|andaman|nicobar|bhutan|tibet/i.test(f.properties.place)).slice(0, 4);
  const fmt = (f: (typeof feats)[number]) => `- M${f.properties.mag.toFixed(1)} ${f.properties.place}, ${istTime(new Date(f.properties.time))} IST${f.properties.tsunami ? " (tsunami flag)" : ""}`;
  return [
    "Earthquakes of magnitude 4.5+ in the past 7 days (USGS, https://earthquake.usgs.gov):",
    ...top.map(fmt),
    ...(near.length ? ["Near India:", ...near.map(fmt)] : ["None of magnitude 4.5+ near India this week."]),
  ].join("\n");
}

async function tech(): Promise<string | null> {
  const res = await get("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8");
  if (!res) return null;
  const hits = ((await res.json()) as { hits?: { title: string; url?: string; points: number; objectID: string }[] }).hits ?? [];
  if (!hits.length) return null;
  return ["Top technology stories now (Hacker News front page):", ...hits.map((h) => `- ${h.title} (${h.points} points) ${h.url ?? `https://news.ycombinator.com/item?id=${h.objectID}`}`)].join("\n");
}

async function wiki(question: string): Promise<string | null> {
  const topic = question
    .replace(/[?!.]/g, " ")
    .replace(/\b(who (is|was)|tell me about|history of|biography of|on wikipedia|wikipedia|what is the capital of|population of|when was|founded|please|the)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (topic.length < 2) return null;
  const s = await get(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(topic)}&limit=1&namespace=0&format=json`);
  const title = s ? ((await s.json()) as [string, string[]])[1]?.[0] : undefined;
  if (!title) return null;
  const res = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
  if (!res) return null;
  const p = (await res.json()) as { title: string; description?: string; extract?: string; content_urls?: { desktop?: { page?: string } } };
  if (!p.extract) return null;
  return `Wikipedia: ${p.title}${p.description ? ` (${p.description})` : ""}\n${p.extract.slice(0, 1400)}\nSource: ${p.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`}`;
}

async function clock(question: string): Promise<string | null> {
  const g = await geocode(placeIn(question, "London"));
  if (!g?.timezone) return null;
  const now = new Date();
  const there = now.toLocaleString("en-IN", { timeZone: g.timezone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const ist = now.toLocaleString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit" });
  return `Local time in ${placeName(g)} (${g.timezone}): ${there}. In India (IST) it is ${ist}.`;
}

/** Fetch live information for a question. Returns text for the model, or null if the source failed. */
export async function liveLookup(question: string, need: LiveNeed): Promise<string | null> {
  try {
    switch (need) {
      case "weather": return (await weather(question)) ?? (await news(question));
      case "aqi": return await aqi(question);
      case "fx": return await fx();
      case "crypto": return await crypto();
      case "markets": return (await markets(question)) ?? (await news(question));
      case "metals": {
        const [m, n] = await Promise.all([metals(), news(`${/silver/i.test(question) ? "silver" : "gold"} rate today India`)]);
        return [m, n].filter(Boolean).join("\n\n") || null;
      }
      case "pincode": return await pincode(question);
      case "ifsc": return await ifsc(question);
      case "define": return await define(question);
      case "quake": return await quake();
      case "tech": return await tech();
      case "wiki": return await wiki(question);
      case "clock": return await clock(question);
      default: return await news(question);
    }
  } catch (err) {
    console.warn("[logic-ai] live lookup failed", need, (err as Error).name);
    return null;
  }
}

/** Short status shown in the chat while the lookup runs. */
export const LIVE_STATUS: Record<LiveNeed, string> = {
  news: "Searching live news",
  weather: "Checking live weather",
  aqi: "Checking air quality",
  fx: "Fetching live exchange rates",
  crypto: "Fetching live crypto prices",
  markets: "Fetching live market prices",
  metals: "Fetching gold and silver prices",
  pincode: "Looking up the PIN code",
  ifsc: "Looking up the IFSC code",
  define: "Looking up the dictionary",
  quake: "Checking recent earthquakes",
  tech: "Fetching top tech stories",
  wiki: "Reading Wikipedia",
  clock: "Checking the local time",
};
