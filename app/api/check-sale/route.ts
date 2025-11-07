import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const SOURCE = "https://blueprint.bryanjohnson.com/";
const KEYWORDS = [
  "sale",
  "save",
  "discount",
  "deal",
  "bundle",
  "% off",
  " off",
  "code",
  "coupon",
  "subscribe",
  "gift",
  "free shipping",
  "free gift",
  "flash",
  "special",
];

const detectStrike = ($: cheerio.CheerioAPI, html: string): boolean => {
  // Check for strikethrough elements
  const strikeElements = $("s, del, .line-through, [style*='line-through']");
  if (strikeElements.length > 0) return true;

  // Check for markdown-style strikethrough: ~~$xx~~
  if (/~~\$?\d+(?:\.\d{2})?~~/i.test(html)) return true;

  // Check for price comparison patterns: $xx was $yy or compare $xx $yy
  if (/\$\d+(?:\.\d{2})?\s*(?:was|compare)\s*\$\d+(?:\.\d{2})?/i.test(html))
    return true;

  return false;
};

const extractBannerMatches = (html: string, bodyText: string): string[] => {
  const matches: string[] = [];
  const patterns = [
    {
      regex: /free\s+(?:shipping|gift|trial|samples?)/i,
      label: "free shipping/gift/trial detected",
    },
    {
      regex: /subscribe\s*&\s*save[^.\n]{0,40}/i,
      label: "subscribe & save offer",
    },
    {
      regex: /\d{1,2}%\s*off[^.\n]{0,40}/i,
      label: "percentage-off language detected",
    },
    {
      regex: /\$\d+(?:\.\d{2})?\s*(?:-|to|–)\s*\$\d+(?:\.\d{2})?/i,
      label: "price range detected",
    },
    {
      regex: /use\s+code\s+[A-Z0-9\-]{3,20}/i,
      label: "promo code detected",
    },
  ];

  for (const pattern of patterns) {
    if (pattern.regex.test(html) || pattern.regex.test(bodyText)) {
      matches.push(pattern.label);
    }
  }

  return matches;
};

export async function GET() {
  try {
    const res = await fetch(SOURCE, { cache: "no-store" });
    if (!res.ok) throw new Error(`fetch ${res.status}`);

    const html = await res.text();
    const $ = cheerio.load(html);
    const bodyText = $("body").text().replace(/\s+/g, " ").toLowerCase();

    // Detect keyword hits
    const hits = KEYWORDS.filter((k) => bodyText.includes(k.toLowerCase()));

    // Detect strikethrough pricing
    const strike = detectStrike($, html);

    // Detect percentage-off language
    const percent = /(\d{1,2})%\s*off/.test(bodyText);

    // Extract banner/snippet matches
    const bannerMatches = extractBannerMatches(html, bodyText);

    // Build reasons array (deduplicated)
    const reasons = Array.from(
      new Set([
        ...hits.slice(0, 6).map((h) => `keyword: "${h}"`),
        ...(strike ? ["strikethrough pricing detected"] : []),
        ...(percent ? ["percentage-off language detected"] : []),
        ...bannerMatches,
      ])
    ).slice(0, 8); // Max 8 reasons

    const onSale = hits.length > 0 || strike || percent || bannerMatches.length > 0;

    return NextResponse.json({
      onSale,
      reasons,
      source: SOURCE,
      checkedAt: new Date().toISOString(),
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "fetch_failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
