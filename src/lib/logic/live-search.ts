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
 *   places ....... OpenStreetMap Nominatim (names, address, phone, hours)
 *   distance ..... OSRM road routing on OpenStreetMap    locate .... Nominatim + Wikipedia
 * Results go to the main model as "LIVE RESULTS", so replies keep the normal
 * style and streaming. Every fetch has a short timeout; on failure the reply
 * says live data could not be fetched rather than guessing.
 */

export type LiveNeed =
  | "news" | "weather" | "aqi" | "fx" | "crypto" | "markets" | "metals"
  | "pincode" | "ifsc" | "define" | "quake" | "tech" | "wiki" | "clock"
  | "places" | "distance" | "locate" | "web";

export type LiveSearchSource = {
  label: string;
  snippet: string;
  url?: string;
};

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
// Local places: "best biryani in Karur", "salons near Gandhipuram", "pubs in Bangalore", "early morning food in Coimbatore".
const PLACE_KINDS: [RegExp, string[], string][] = [
  [/\b(beauty ?parlou?rs?|salons?|spa|hair ?(cut|dresser|salon)|barber|makeup)\b/i, ["beauty shop", "hairdresser"], "beauty parlours and salons"],
  [/\b(bars?|pubs?|night ?(life|clubs?|outs?|outings?)|brewer(y|ies)|lounges?|wine shop|tasmac)\b/i, ["pub", "bar", "nightclub"], "bars, pubs and nightlife"],
  [/\b(theat(er|re)s?|cinemas?|movie halls?|multiplex(es)?)\b/i, ["cinema"], "cinemas and theatres"],
  [/\b(shirts?|cloth(es|ing)|dress(es|ing)?|fashion|garments?|textiles?|sarees?|boutiques?|apparel)\b/i, ["clothes shop", "boutique"], "clothes and fashion shops"],
  [/\b(lodges?|stay|resorts?|hotels? to stay|rooms?|guest ?house|homestay|accommodation)\b/i, ["hotel", "guest house"], "places to stay"],
  [/\b(caf(e|é)s?|coffee|tea shops?|bakery|bakeries|sweets?|desserts?|ice ?cream)\b/i, ["cafe", "bakery"], "cafés and bakeries"],
  [/\b(hotels?|restaurants?|food|eat|biryani|mess|meals|tiffin|breakfast|dinner|lunch|parotta|non[- ]?veg|veg)\b/i, ["restaurant", "fast food"], "restaurants and food"],
  [/\b(hospitals?|clinics?|doctors?)\b/i, ["hospital", "clinic"], "hospitals and clinics"],
  [/\b(pharmac(y|ies)|medical shops?|chemists?)\b/i, ["pharmacy"], "pharmacies"],
  [/\b(malls?|shopping)\b/i, ["mall"], "malls"],
  [/\b(temples?|churches|church|mosques?|dargah)\b/i, ["place of worship"], "places of worship"],
  [/\b(parks?|tourist (places?|spots?|attractions?)|places to visit|sightseeing|picnic)\b/i, ["tourist attraction", "park"], "places to visit"],
  [/\b(gyms?|fitness)\b/i, ["gym"], "gyms"],
  [/\b(petrol (bunks?|pumps?)|fuel stations?)\b/i, ["fuel"], "fuel stations"],
  [/\b(atms?|banks?)\b/i, ["atm", "bank"], "banks and ATMs"],
];
const PLACES_ASK = /\b(best|top|good|famous|popular|nice|list|recommend|suggest|where (can|do|should) i|where to|near|nearby|around|in|at)\b/i;
const DISTANCE = /\b(distance|how (many|much) (km|kms|kilomet(er|re)s?|miles|hours?|time)|how far|km from|travel time|drive from|route from)\b/i;
const LOCATE = /\b(where is|where's|location of|how to reach|which area is|famous for|known for|special about|enga iruku|enga irukku|enga irukkudhu)\b|எங்கே|எங்க உள்ளது|எங்கு உள்ளது|எங்க இருக்கு|அமைந்துள்ளது|பற்றி சொல்/i;
const WIKI = /\b(who (is|was)|tell me about|history of|biography of|wikipedia|what is the capital of|founded|population of)\b/i;
const WEB_RESEARCH = /\b(question paper|public exam|board exam|previous year|pyq|blueprint|marking scheme|important questions?|syllabus|exam\s+20\d{2}|20(?:2[0-9]|1[5-9])\s*(?:to|[-–])\s*202\d|10th|11th|12th|hsc|sslc|cbse|icse|neet|jee|search\s+(online|the web|internet)|look\s+up|find\s+online|latest\s+syllabus|deep\s+research)\b/i;
export const ENTERTAINMENT_WEB = /\b(upcoming\s+(movies?|films?|releases?|shows?|series)|new\s+(movies?|films?|releases?)|now\s+(showing|playing|in\s+theat(er|re)s?)|movies?\s+(in\s+theat(er|re)s?|this\s+(week|month|year)|202[5-9])|secret\s+wars|avengers|doomsday|marvel|mcu|box\s+office|trailer|teaser|release\s+date|ott\s+release|kollywood|bollywood|tollywood|hollywood|cast\s+and\s+crew|movie\s+theor(y|ies)|fan\s+theor(y|ies))\b/i;

/** Which live source a question needs, or null. Questions about the company use company knowledge instead. */
export function liveNeed(question: string): LiveNeed | null {
  const q = question.trim();
  if (q.length < 4 || COMPANY_TOPIC.test(q)) return null;
  if (DISTANCE.test(q) && /\bfrom\b|\bto\b|\band\b/i.test(q)) return "distance";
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
  if (LOCATE.test(q)) return "locate";
  if (PLACES_ASK.test(q) && PLACE_KINDS.some(([re]) => re.test(q)) && /\b(in|at|near|around)\s+[A-Za-z]/i.test(q)) return "places";
  if (WEB_RESEARCH.test(q) || ENTERTAINMENT_WEB.test(q)) return "web";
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

type NewsItem = { title: string; summary: string; source: string; when: Date };

function rssItems(xml: string, sourceTag: string): NewsItem[] {
  const out: NewsItem[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = m[1];
    const pick = (tag: string) => decode(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");
    let title = pick("title");
    const source = pick(sourceTag).replace(/ on MSN$/, "");
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    const when = new Date(pick("pubDate"));
    // Strip any HTML and links from the summary; we only pass plain text to the model.
    const summary = pick("description").replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    if (!title || Number.isNaN(when.getTime())) continue;
    out.push({ title, summary: summary && !summary.startsWith(title.slice(0, 40)) ? summary : "", source, when });
  }
  return out;
}

const newsKey = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter(Boolean).slice(0, 7).join(" ");

/** Latest news as plain text (no links): Bing News for story summaries, Google News for extra headlines. */
async function news(question: string): Promise<string | null> {
  const terms = searchTerms(question) || question.slice(0, 120);
  const [bing, google] = await Promise.all([
    get(`https://www.bing.com/news/search?q=${encodeURIComponent(terms)}&format=rss&mkt=en-IN`),
    get(`https://news.google.com/rss/search?q=${encodeURIComponent(`${terms} when:3d`)}&hl=en-IN&gl=IN&ceid=IN:en`),
  ]);
  const items = [
    ...(bing ? rssItems(await bing.text(), "News:Source") : []),
    ...(google ? rssItems(await google.text(), "source") : []),
  ];
  if (!items.length) return null;
  const cutoff = Date.now() - 4 * 86_400_000;
  const seen = new Set<string>();
  const top = items
    .filter((h) => h.when.getTime() >= cutoff)
    .sort((a, b) => Number(Boolean(b.summary)) - Number(Boolean(a.summary)) || b.when.getTime() - a.when.getTime())
    .filter((h) => {
      const k = newsKey(h.title);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 8)
    .sort((a, b) => b.when.getTime() - a.when.getTime());
  if (!top.length) return null;
  return [
    `Latest news for "${terms}" (newest first; times in IST; plain text, no links):`,
    ...top.map((h) => `- ${h.title}${h.summary ? ` — ${h.summary}` : ""} [${h.source || "news report"}, ${istTime(h.when)}]`),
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

/** Find a city or town; Indian places first (so "Bangalore" is Bengaluru, not a namesake abroad). */
async function geocode(place: string): Promise<Place | undefined> {
  const name = place.replace(/\bbangalore\b/i, "Bengaluru").replace(/\bbombay\b/i, "Mumbai").replace(/\bmadras\b/i, "Chennai").replace(/\bcalcutta\b/i, "Kolkata").replace(/\bkovai\b/i, "Coimbatore");
  const india = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json&countryCode=IN`);
  const hit = india ? ((await india.json()) as { results?: Place[] }).results?.[0] : undefined;
  if (hit) return hit;
  const geo = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`);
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
    `Weather for ${placeName(g)} (Open-Meteo):`,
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
    "Earthquakes of magnitude 4.5+ in the past 7 days (USGS):",
    ...top.map(fmt),
    ...(near.length ? ["Near India:", ...near.map(fmt)] : ["None of magnitude 4.5+ near India this week."]),
  ].join("\n");
}

async function tech(): Promise<string | null> {
  const res = await get("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8");
  if (!res) return null;
  const hits = ((await res.json()) as { hits?: { title: string; url?: string; points: number }[] }).hits ?? [];
  if (!hits.length) return null;
  const site = (u?: string) => (u ? new URL(u).hostname.replace(/^www\./, "") : "news.ycombinator.com");
  return ["Top technology stories now (Hacker News front page; plain text, no links):", ...hits.map((h) => `- ${h.title} [${site(h.url)}, ${h.points} points]`)].join("\n");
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
  return `Wikipedia: ${p.title}${p.description ? ` (${p.description})` : ""}\n${p.extract.slice(0, 1400)}`;
}

async function clock(question: string): Promise<string | null> {
  const g = await geocode(placeIn(question, "London"));
  if (!g?.timezone) return null;
  const now = new Date();
  const there = now.toLocaleString("en-IN", { timeZone: g.timezone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const ist = now.toLocaleString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit" });
  return `Local time in ${placeName(g)} (${g.timezone}): ${there}. In India (IST) it is ${ist}.`;
}

// OpenStreetMap (Nominatim) asks for at most one request per second and a clear User-Agent.
let lastNominatim = 0;
async function nominatim(params: string): Promise<NominatimHit[]> {
  const wait = lastNominatim + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastNominatim = Date.now();
  const res = await get(`https://nominatim.openstreetmap.org/search?${params}&format=jsonv2&addressdetails=1&extratags=1&countrycodes=in&accept-language=en`, 9000);
  return res ? ((await res.json()) as NominatimHit[]) : [];
}

type NominatimHit = {
  name?: string; display_name: string; lat: string; lon: string; category?: string; type?: string; addresstype?: string;
  address?: Record<string, string>; extratags?: Record<string, string>;
};

const cleanPlace = (s: string) => s.replace(/\b(district|city|town|tamil ?nadu|india)\b/gi, " ").replace(/\s+/g, " ").trim();

function addressOf(h: NominatimHit): string {
  const a = h.address ?? {};
  const parts = [a.house_number && a.road ? `${a.house_number}, ${a.road}` : a.road, a.neighbourhood ?? a.suburb ?? a.quarter, a.city ?? a.town ?? a.village ?? a.county, a.postcode];
  const out = parts.filter(Boolean).join(", ");
  return out || h.display_name.split(",").slice(1, 4).join(",").trim();
}

function placeLine(h: NominatimHit): string {
  const t = h.extratags ?? {};
  const phone = t.phone ?? t["contact:phone"] ?? t["contact:mobile"];
  const bits = [
    t.cuisine ? `cuisine: ${t.cuisine.replace(/;/g, ", ").replace(/_/g, " ")}` : "",
    t.opening_hours ? `hours: ${t.opening_hours}` : "",
    phone ? `phone: ${phone.split(";")[0].trim()}` : "",
    t.stars ? `${t.stars}-star` : "",
    t.diet_vegetarian === "only" ? "pure veg" : "",
  ].filter(Boolean);
  return `- ${h.name} (${(h.type ?? "").replace(/_/g, " ")}) — ${addressOf(h)}${bits.length ? `; ${bits.join("; ")}` : ""}`;
}

async function places(question: string): Promise<string | null> {
  const kind = PLACE_KINDS.find(([re]) => re.test(question));
  if (!kind) return null;
  const where = cleanPlace(question.match(/\b(?:in|at|near|around)\s+([A-Za-z][A-Za-z .'-]{1,40}?)(?:\s+(?:today|tonight|now|early|morning|night|area|city|district|for|with|that|which)\b|[?.!,]|$)/i)?.[1] ?? "");
  if (!where) return null;
  const [, phrases, label] = kind;
  const seen = new Set<string>();
  const hits: NominatimHit[] = [];
  for (const phrase of phrases.slice(0, 2)) {
    for (const h of await nominatim(`q=${encodeURIComponent(`${phrase} in ${where}`)}&limit=15`)) {
      const k = (h.name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!h.name || seen.has(k)) continue;
      seen.add(k);
      hits.push(h);
    }
    if (hits.length >= 12) break;
  }
  if (!hits.length) return `OpenStreetMap has no listed ${label} for "${where}".`;
  // Places with more details first (phone, hours, cuisine), then early openers if asked.
  const early = /early|morning|breakfast|tiffin|5 ?am|6 ?am/i.test(question);
  const score = (h: NominatimHit) => {
    const t = h.extratags ?? {};
    return (t.phone || t["contact:phone"] ? 2 : 0) + (t.opening_hours ? 1 : 0) + (t.cuisine ? 1 : 0) + (early && /0[4-6]:/.test(t.opening_hours ?? "") ? 3 : 0);
  };
  const top = hits.sort((a, b) => score(b) - score(a)).slice(0, 12);
  return [
    `${label[0].toUpperCase()}${label.slice(1)} listed in and around ${where} (OpenStreetMap community data; it has names and addresses but no ratings, and phone numbers or hours only where volunteers added them):`,
    ...top.map(placeLine),
  ].join("\n");
}

async function point(name: string): Promise<{ lat: number; lon: number; label: string } | null> {
  const g = await geocode(name);
  if (g) return { lat: g.latitude, lon: g.longitude, label: placeName(g) };
  const h = (await nominatim(`q=${encodeURIComponent(name)}&limit=1`))[0];
  return h ? { lat: Number(h.lat), lon: Number(h.lon), label: h.display_name.split(",").slice(0, 3).join(",") } : null;
}

async function distance(question: string): Promise<string | null> {
  const q = question.replace(/[?!.]/g, " ");
  const far = q.match(/\bhow far is\s+(.+?)\s+from\s+(.+?)(?:\s+(?:by|via|in|road)\b|$)/i);
  const m =
    (far ? ([far[0], far[2], far[1]] as unknown as RegExpMatchArray) : null) ??
    q.match(/\bfrom\s+(.+?)\s+to\s+(.+?)(?:\s+(?:by|via|in|distance|km|kms|kilomet\w*|road|car|bike|bus)\b|$)/i) ??
    q.match(/\bbetween\s+(.+?)\s+and\s+(.+?)(?:\s+(?:by|via|in|distance|km|kms|kilomet\w*|road)\b|$)/i) ??
    q.match(/^\s*(?:how far is\s+)?(.+?)\s+to\s+(.+?)(?:\s+(?:distance|km|kms|kilomet\w*|how far|how many)\b|$)/i);
  if (!m) return null;
  const [aName, bName] = [cleanPlace(m[1].replace(/\b(how many|km|kms|what is the|distance|the)\b/gi, " ")), cleanPlace(m[2])];
  if (!aName || !bName) return null;
  const [a, b] = [await point(aName), await point(bName)];
  if (!a || !b) return null;
  const straight = haversineKm(a.lat, a.lon, b.lat, b.lon);
  const res = await get(`https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false`, 9000);
  const r = res ? ((await res.json()) as { routes?: { distance: number; duration: number }[] }).routes?.[0] : undefined;
  const lines = [`Distance from ${a.label} to ${b.label}:`];
  if (r) {
    const h = Math.floor(r.duration / 3600), mins = Math.round((r.duration % 3600) / 60);
    lines.push(`- By road (fastest driving route, OSRM / OpenStreetMap): ${Math.round(r.distance / 1000)} km, about ${h ? `${h} h ` : ""}${mins} min without traffic or stops`);
  }
  lines.push(`- Straight-line distance: ${Math.round(straight)} km`);
  lines.push("Real travel time is usually 15–30% longer with traffic, tolls and breaks.");
  return lines.join("\n");
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(x));
}

/** Strip question words (English, Tanglish, Tamil) and district/taluk qualifiers, leaving the place name. */
function placeNameFrom(question: string): string {
  return question
    .replace(/[?!.]/g, " ")
    .replace(/\b[A-Za-z][A-Za-z.-]{2,30}\s+(?:district|dist\.?|taluk|taluka|sub-?district|block)\b/gi, " ")
    .replace(/[\u0B80-\u0BFF]{3,30}\s*(?:மாவட்டம்|வட்டம்|தாலுகா)/g, " ")
    .replace(/\b(where is|where's|location of|how to reach|which area is|what is|is|famous for|known for|special about|the|please|tell me|located|village|town|in|enga|iruku|irukku|irukkudhu|sollu|sollunga|pathi)\b/gi, " ")
    .replace(/எங்கே|எங்கு|எங்க|உள்ளது|இருக்கு|இருக்கிறது|அமைந்துள்ளது|பற்றி|சொல்லுங்கள்|சொல்லு|கிராமம்|ஊர்/g, " ")
    .replace(/[,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function locate(question: string): Promise<string | null> {
  const name = placeNameFrom(question);
  if (name.length < 2) return null;
  const { placeCandidates, adminHints } = await import("./place-names");
  const candidates = placeCandidates(name, question, 14);
  // 1) OpenStreetMap with each spelling (Nominatim allows ~1 request per second, so at most 4 tries).
  let hit: NominatimHit | undefined;
  let usedName = candidates[0] ?? name;
  for (const c of candidates.slice(0, 4)) {
    hit = (await nominatim(`q=${encodeURIComponent(c)}&limit=1`))[0];
    if (hit) {
      usedName = c;
      break;
    }
  }
  // 2) Open-Meteo's GeoNames index, which lists many villages OSM spells differently.
  let geo: Place | undefined;
  if (!hit) {
    for (const c of candidates.map((x) => x.split(",")[0].trim()).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6)) {
      geo = await geocode(c);
      if (geo) {
        usedName = c;
        break;
      }
    }
  }
  const out: string[] = [];
  if (hit) {
    const a = hit.address ?? {};
    out.push(
      `${hit.name || usedName} (OpenStreetMap): ${(hit.type ?? hit.addresstype ?? "place").replace(/_/g, " ")} in ${[a.suburb ?? a.neighbourhood ?? a.village, a.city ?? a.town ?? a.county, a.state_district, a.state].filter(Boolean).join(", ")}${a.postcode ? `, PIN ${a.postcode}` : ""}. Coordinates ${Number(hit.lat).toFixed(4)}, ${Number(hit.lon).toFixed(4)}. Map: https://www.openstreetmap.org/?mlat=${Number(hit.lat).toFixed(5)}&mlon=${Number(hit.lon).toFixed(5)}#map=14/${Number(hit.lat).toFixed(5)}/${Number(hit.lon).toFixed(5)}`,
    );
  } else if (geo) {
    out.push(`${placeName(geo)} (GeoNames): coordinates ${geo.latitude.toFixed(4)}, ${geo.longitude.toFixed(4)}.`);
  }
  const w = await wiki(`tell me about ${usedName.split(",")[0]}`).catch(() => null);
  if (w) out.push(w);
  // 3) Web search as the last tier.
  if (!hit && !geo) {
    const web = await webSearch(`${usedName} village ${adminHints(question).join(" ")} Tamil Nadu`).catch(() => null);
    if (web) out.push(web);
  }
  if (out.length === 0) {
    const district = adminHints(question)[0];
    const d = district ? await geocode(district) : undefined;
    return `No map record matched "${name}" (tried: ${candidates.slice(0, 5).join(" / ")}). It is likely a small village that online maps list under another spelling.${d ? ` It is in ${placeName(d)} district area (district centre at ${d.latitude.toFixed(3)}, ${d.longitude.toFixed(3)}).` : ""} Suggest the person share the nearest town or PIN code.`;
  }
  if (/famous|known|special|visit/i.test(question)) {
    const p = await places(`places to visit in ${usedName.split(",")[0]}`);
    if (p) out.push(p);
  }
  return out.join("\n\n");
}

function stripTags(html: string): string {
  return decode(html.replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim());
}

function decodeDdgUrl(raw: string): string | undefined {
  const cleaned = decode(raw).trim();
  if (!cleaned) return undefined;
  try {
    const full = cleaned.startsWith("//") ? `https:${cleaned}` : cleaned;
    const u = new URL(full.startsWith("http") ? full : `https://duckduckgo.com${full}`);
    const uddg = u.searchParams.get("uddg");
    if (uddg && /^https?:\/\//i.test(uddg)) return uddg;
    if (/^https?:\/\//i.test(full) && !u.hostname.endsWith("duckduckgo.com")) return full;
  } catch {
    /* ignore malformed */
  }
  return undefined;
}

function rssItemsWithLinks(xml: string, sourceTag: string): Array<NewsItem & { link?: string }> {
  const out: Array<NewsItem & { link?: string }> = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = m[1];
    const pick = (tag: string) => decode(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");
    let title = pick("title");
    const source = pick(sourceTag).replace(/ on MSN$/, "");
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    const link = pick("link");
    const when = new Date(pick("pubDate"));
    const summary = pick("description").replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    if (!title || Number.isNaN(when.getTime())) continue;
    out.push({
      title,
      summary: summary && !summary.startsWith(title.slice(0, 40)) ? summary : "",
      source,
      when,
      link: /^https?:\/\//i.test(link) ? link : undefined,
    });
  }
  return out;
}

function buildAcademicSearchQuery(question: string, base: string): string {
  const q = question.toLowerCase();
  if (/\b(10th|11th|12th|public exam|board exam|question paper|pyq|blueprint)\b/i.test(q)) {
    const board = /\bcbse|ncert\b/i.test(q) ? "CBSE" : /\bicse|isc\b/i.test(q) ? "ICSE" : /\btn|tamil\s*nadu|hse|sslc\b/i.test(q) ? "Tamil Nadu HSE" : "Class 12 CBSE Tamil Nadu HSE";
    return `${board} ${base} syllabus weightage important questions`;
  }
  return base;
}

/** General web + academic/exam search returning both model-safe plain text and structured View Sources links. */
async function webSearchRich(question: string): Promise<{ text: string | null; sources: LiveSearchSource[] }> {
  const cleanQuery = buildAcademicSearchQuery(question, searchTerms(question) || question.slice(0, 120)).slice(0, 160);
  const [ddgHtml, ddgApi, bingNews, googleArchive, wikiSearch, wikiRes] = await Promise.all([
    get(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(cleanQuery)}`, 8000),
    get(`https://api.duckduckgo.com/?q=${encodeURIComponent(cleanQuery)}&format=json&no_html=1&skip_disambig=1`, 6000),
    get(`https://www.bing.com/news/search?q=${encodeURIComponent(cleanQuery)}&format=rss&mkt=en-IN`, 7000),
    get(`https://news.google.com/rss/search?q=${encodeURIComponent(cleanQuery)}&hl=en-IN&gl=IN&ceid=IN:en`, 7000),
    get(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQuery)}&srlimit=4&format=json`, 6000),
    wiki(cleanQuery),
  ]);

  const sections: string[] = [];
  const sources: LiveSearchSource[] = [];
  const seenUrls = new Set<string>();
  const addSource = (item: LiveSearchSource) => {
    if (sources.length >= 10) return;
    const key = item.url || item.label.toLowerCase();
    if (seenUrls.has(key)) return;
    seenUrls.add(key);
    sources.push(item);
  };

  if (ddgHtml) {
    const html = await ddgHtml.text();
    const anchors = [...html.matchAll(/class="result__a"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
    const snippets = [...html.matchAll(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => stripTags(m[1]));
    const rows: string[] = [];
    anchors.slice(0, 8).forEach((m, i) => {
      const url = decodeDdgUrl(m[1]);
      const title = stripTags(m[2]);
      const snip = snippets[i] || "";
      if (!title) return;
      rows.push(`- ${title}${snip ? ` — ${snip}` : ""}`);
      addSource({ label: title, snippet: snip || title, ...(url ? { url } : {}) });
    });
    if (rows.length) sections.push(`Web search findings for "${cleanQuery}" (plain text summaries):\n${rows.join("\n")}`);
  }

  if (ddgApi) {
    try {
      const j = (await ddgApi.json()) as { Heading?: string; AbstractText?: string; AbstractURL?: string; RelatedTopics?: Array<{ Text?: string; FirstURL?: string }> };
      const ddgLines = [
        j.AbstractText ? `- ${j.Heading ? `${j.Heading}: ` : ""}${j.AbstractText}` : "",
        ...(j.RelatedTopics ?? []).slice(0, 4).map((t) => (t.Text ? `- ${t.Text}` : "")),
      ].filter(Boolean);
      if (j.AbstractText) addSource({ label: j.Heading || "Reference Overview", snippet: j.AbstractText, ...(j.AbstractURL ? { url: j.AbstractURL } : {}) });
      if (ddgLines.length) sections.push(`Reference overview:\n${ddgLines.join("\n")}`);
    } catch {
      /* ignore */
    }
  }

  const newsRows = [
    ...(bingNews ? rssItemsWithLinks(await bingNews.text(), "News:Source") : []),
    ...(googleArchive ? rssItemsWithLinks(await googleArchive.text(), "source") : []),
  ].slice(0, 6);
  if (newsRows.length) {
    sections.push(`Recent & archive public coverage:\n${newsRows.map((h) => `- ${h.title}${h.summary ? ` — ${h.summary}` : ""} [${h.source || "source"}, ${istTime(h.when)}]`).join("\n")}`);
    for (const h of newsRows.slice(0, 4)) {
      addSource({
        label: h.source ? `${h.title} (${h.source})` : h.title,
        snippet: h.summary || `${h.title} — ${istTime(h.when)}`,
        ...(h.link ? { url: h.link } : {}),
      });
    }
  }

  if (wikiSearch) {
    try {
      const wj = (await wikiSearch.json()) as { query?: { search?: Array<{ title: string; snippet: string }> } };
      const hits = wj.query?.search ?? [];
      if (hits.length) {
        const wLines = hits.slice(0, 3).map((h) => {
          const cleanSnip = stripTags(h.snippet);
          const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, "_"))}`;
          addSource({ label: `${h.title} — Wikipedia`, snippet: cleanSnip, url });
          return `- ${h.title}: ${cleanSnip}`;
        });
        sections.push(`Reference topics:\n${wLines.join("\n")}`);
      }
    } catch {
      /* ignore */
    }
  }

  if (wikiRes) sections.push(wikiRes);
  return { text: sections.length ? sections.join("\n\n") : null, sources };
}

async function webSearch(question: string): Promise<string | null> {
  return (await webSearchRich(question)).text;
}

/** Fetch live information plus structured View Sources citations. */
export async function liveLookupRich(question: string, need: LiveNeed): Promise<{ text: string | null; sources: LiveSearchSource[] }> {
  try {
    if (need === "web") {
      return await webSearchRich(question);
    }
    const text = await liveLookup(question, need);
    return { text, sources: [] };
  } catch (err) {
    console.warn("[logic-ai] live lookup rich failed", need, (err as Error).name);
    return { text: null, sources: [] };
  }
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
      case "places": return await places(question);
      case "distance": return await distance(question);
      case "locate": return await locate(question);
      case "web": return await webSearch(question);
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
  places: "Finding places on the map",
  distance: "Calculating the road distance",
  locate: "Looking up the location",
  web: "Searching the web",
};

/** Extra answer rules sent only with place, distance and location results. */
export const PLACE_RULES =
  "LOCAL PLACES: when LIVE WEB RESULTS list places, give a clean numbered list: bold name, then area/address, phone and hours exactly as listed (omit what is missing; never invent a phone number, address or hours). For 'best' or 'famous' questions, also add well-known, long-established names you are confident about from general knowledge (marked 'well known locally', without phone numbers unless listed), then one line of practical tips (peak hours, what to try, booking). For early-morning food, put places that open before 7 am first. For bars and pubs, mention they serve only adults (21+ in Tamil Nadu and Karnataka) and to never drink and drive. For distances, give the road distance and driving time from the results, plus a practical note on routes, tolls or trains/buses when useful.";

export const ENTERTAINMENT_RULES =
  "MOVIES & ENTERTAINMENT: Never reply with a bare 'required details are not available' for upcoming movies, current theatrical releases, or franchises like Avengers: Secret Wars. Structure your answer cleanly into: (1) Confirmed Facts from LIVE WEB RESULTS & verified knowledge (release window, cast, director, studios, current theatrical/OTT status), (2) Popular Theories & Comic-Book Context (explicitly labeled as 'Popular Theories / Speculation' when unconfirmed by Marvel/studios, e.g., Battleworld, multiverse variants, Doctor Doom storylines), and (3) Practical Booking/Watch context if helpful. Keep confirmed facts strictly distinct from fan theories.";
