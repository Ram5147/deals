const $ = id => document.getElementById(id);
const store = {
  get: (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let deals = [], shown = 24, onlySaved = false, saved = new Set(store.get("saved", []));
const filters = ["q", "store", "cat", "off", "kind", "sort", "premium"];

const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text || "", className: cls || "" });
const toast = t => { $("toast").textContent = t; setTimeout(() => $("toast").textContent = "", 2000); };
const copy = (t, msg) => navigator.clipboard.writeText(t).then(() => toast(msg), () => toast("Couldn’t copy"));
const button = (label, fn) => Object.assign(el("button", label), { onclick: fn, type: "button" });

function card(d) {
  const a = el("article"), body = el("div", "", "body"), acts = el("div", "", "acts");
  const link = Object.assign(el("a", "Get deal", "go"), { href: d.link, target: "_blank", rel: "sponsored nofollow noopener" });
  acts.append(link);
  if (d.code) acts.append(button(`Copy ${d.code}`, () => copy(d.code, "Code copied")));
  acts.append(
    button(saved.has(d.id) ? "Unsave" : "Save", () => {
      saved.has(d.id) ? saved.delete(d.id) : saved.add(d.id);
      store.set("saved", [...saved]); render();
    }),
    button("Share", () => navigator.share
      ? navigator.share({ title: d.title, url: d.link }).catch(() => {})
      : copy(d.link, "Link copied")));
  if (d.image?.startsWith("https://")) {
    const img = Object.assign(el("img", "", "logo-img"), { src: d.image, alt: "", loading: "lazy" });
    img.onerror = () => img.remove();
    body.append(img);
  }
  const rupees = n => `\u20B9${n.toLocaleString("en-IN")}`;
  body.append(el("strong", d.store), el("p", d.title));
  if (d.price) {
    const p = el("p", "", "price");
    p.append(el("b", rupees(d.price)));
    if (d.mrp > d.price) p.append(" ", el("s", rupees(d.mrp), "soft"));
    body.append(p);
  }
  body.append(
    el("p", d.ends ? `Ends ${new Date(d.ends).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "No end date listed", "soft"), acts);
  a.append(el("div", d.off ? `${d.off}% off` : "Offer", "stub"), body);
  return a;
}

function render() {
  const q = $("q").value.trim().toLowerCase(), kind = $("kind").value, today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const list = deals.filter(d =>
    (!d.ends || d.ends >= today) &&
    `${d.title} ${d.store} ${d.brand}`.toLowerCase().includes(q) &&
    (!$("store").value || d.store === $("store").value) &&
    (!$("cat").value || d.cats.includes($("cat").value)) &&
    d.off >= Number($("off").value) &&
    (!kind || (kind === "code") === Boolean(d.code)) &&
    (!$("premium").checked || d.brand) &&
    (!onlySaved || saved.has(d.id)));
  const by = { off: (a, b) => b.off - a.off, new: (a, b) => b.added.localeCompare(a.added),
    end: (a, b) => (a.ends || "9999").localeCompare(b.ends || "9999") };
  list.sort(by[$("sort").value]);
  $("list").replaceChildren(...list.slice(0, shown).map(card));
  if (!list.length) $("list").append(el("p", onlySaved ? "No saved deals match. Tap Save on a deal to keep it here." : "No deals match. Try clearing filters."));
  $("more").hidden = list.length <= shown;
  $("savedN").textContent = saved.size;
}

function apply() {
  document.documentElement.dataset.theme = $("theme").value;
  $("list").className = $("layout").value;
  store.set("prefs", { theme: $("theme").value, layout: $("layout").value });
}

const prefs = store.get("prefs", {});
$("theme").value = prefs.theme || ""; $("layout").value = prefs.layout || ""; apply();
$("theme").onchange = $("layout").onchange = apply;
filters.forEach(id => $(id).oninput = () => { shown = 24; render(); });
$("more").onclick = () => { shown += 24; render(); };
$("clear").onclick = () => { ["q", "store", "cat", "kind"].forEach(id => $(id).value = ""); $("off").value = "0"; $("premium").checked = false; render(); };
$("savedBtn").onclick = () => { onlySaved = !onlySaved; $("savedBtn").setAttribute("aria-pressed", onlySaved); render(); };
$("setBtn").onclick = () => $("settings").showModal();
$("wipe").onclick = () => { saved.clear(); store.set("saved", []); render(); toast("Saved deals deleted"); };

fetch("deals.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : Promise.reject()).then(data => {
  deals = data.deals;
  const fill = (id, values) => [...new Set(values)].sort().forEach(v => $(id).add(new Option(v, v)));
  fill("store", deals.map(d => d.store)); fill("cat", deals.flatMap(d => d.cats));
  $("meta").textContent = `${deals.length} offers. Updated ${new Date(data.updated).toLocaleString("en-IN")}.`;
  render();
}).catch(() => $("meta").textContent = "Deals couldn’t load. Refresh the page to try again.");
