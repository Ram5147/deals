import { readFileSync, writeFileSync } from "node:fs";
const read = f => JSON.parse(readFileSync(f, "utf8"));
const { minOff, premiumBrands } = read("config.json");
const key = process.env.CUELINKS_KEY;
let feed = [];
if (key) {
  for (let p = 1; p <= 20; p++) {
    const r = await fetch(`https://developers.cuelinks.com/pub_api/v3/offers?per_page=500&page=${p}`,
      { headers: { Authorization: `Token ${key}` } });
    if (!r.ok) throw new Error(`Cuelinks error ${r.status}`); // live site stays unchanged
    const { data } = await r.json();
    feed.push(...data);
    if (data.length < 500) break;
  }
} else if (process.env.CI) throw new Error("CUELINKS_KEY secret is missing");

// Store logos and approval status. If this fails, deals still publish without them.
const stores = new Map();
if (key) try {
  for (let p = 1; p <= 20; p++) {
    const r = await fetch(`https://developers.cuelinks.com/pub_api/v3/campaigns?country_id=252&per_page=500&page=${p}`,
      { headers: { Authorization: `Token ${key}` } });
    if (!r.ok) throw new Error(r.status);
    const { data } = await r.json();
    data.forEach(c => stores.set(c.id, c));
    if (data.length < 500) break;
  }
} catch (e) { console.log(`Store details unavailable: ${e.message}`); }
const allowed = d => ["open", "approved", undefined].includes(stores.get(d.campaign_id)?.access_status);
console.log(`Skipped ${feed.filter(d => !allowed(d)).length} offers from stores you are not approved for`);
feed = feed.filter(allowed);

const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const brands = premiumBrands.map(b => [b, new RegExp(`(^|\\W)${esc(b)}($|\\W)`, "i")]);
const deals = [...read("manual.json"), ...feed].map(d => ({
  id: String(d.id), title: d.title || "", store: d.campaign_name || "Store",
  code: d.coupon_code || "", link: d.tracking_url || "", ends: (d.end_date || "").slice(0, 10),
  off: Math.round(Number(d.percent_off) || Number(d.title?.match(/(\d{1,2})\s*%\s*off/i)?.[1]) || 0),
  cats: (d.categories || []).map(c => c.name),
  brand: brands.find(([, re]) => re.test(`${d.title} ${d.campaign_name}`))?.[0] || "",
  added: d.created_at || "",
  image: stores.get(d.campaign_id)?.image || "",
  price: Number(d.discount_price) || 0, mrp: Number(d.original_price) || 0
})).filter(d => d.link.startsWith("https://") && (!d.ends || d.ends >= today) && d.off >= minOff);

writeFileSync("public/deals.json", JSON.stringify({ updated: new Date().toISOString(), deals }));
console.log(`Built ${deals.length} deals`);
