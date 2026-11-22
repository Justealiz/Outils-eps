// Génère index.html à partir des meta.json présents dans chaque dossier à la racine (*/meta.json)
// Aucune dépendance externe — Node natif (fs/path) suffit.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const outilsDir = root;
const IGNORES = new Set(["scripts", "node_modules"]);

const folders = fs
  .readdirSync(outilsDir)
  .filter((f) => !f.startsWith(".") && !IGNORES.has(f))
  .filter((f) => fs.statSync(path.join(outilsDir, f)).isDirectory())
  .filter((f) => fs.existsSync(path.join(outilsDir, f, "meta.json")));

const tools = [];

for (const folder of folders) {
  const metaPath = path.join(outilsDir, folder, "meta.json");
  if (!fs.existsSync(metaPath)) {
    console.warn(`⚠️  ${folder}/meta.json manquant — ignoré.`);
    continue;
  }
  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
    if (!meta.title) {
      console.warn(`⚠️  ${folder}/meta.json sans "title" — ignoré.`);
      continue;
    }
    tools.push({ ...meta, slug: folder });
  } catch (e) {
    console.warn(`⚠️  ${folder}/meta.json invalide (${e.message}) — ignoré.`);
  }
}

// Tri : "order" croissant si défini, puis alphabétique sur le titre
tools.sort((a, b) => {
  const oa = a.order ?? 99;
  const ob = b.order ?? 99;
  if (oa !== ob) return oa - ob;
  return a.title.localeCompare(b.title, "fr");
});

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const QR_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>`;

const cardsHtml = tools
  .map((t) => {
    const tagsHtml = (t.tags || [])
      .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
      .join("");
    const href = `${encodeURI(t.slug)}/`;
    return `      <div class="card-wrap">
        <a class="card" href="${href}">
          <div class="card-icon">${t.emoji || "🔧"}</div>
          <h3>${escapeHtml(t.title)}</h3>
          <p>${escapeHtml(t.description || "")}</p>
          ${tagsHtml ? `<div class="tags">${tagsHtml}</div>` : ""}
        </a>
        <button type="button" class="qr-btn" data-href="${href}" data-title="${escapeHtml(t.title)}" data-emoji="${escapeHtml(t.emoji || "🔧")}" aria-label="QR code de ${escapeHtml(t.title)}">${QR_ICON}</button>
      </div>`;
  })
  .join("\n");

const templatePath = path.join(root, "index.template.html");
const template = fs.readFileSync(templatePath, "utf-8");
const output = template
  .replace("<!-- TOOLS_GRID -->", cardsHtml)
  .replace("<!-- TOOLS_COUNT -->", String(tools.length))
  .replace(
    "<!-- LAST_UPDATE -->",
    new Date().toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  );

fs.writeFileSync(path.join(root, "index.html"), output);
console.log(`✅ index.html généré avec ${tools.length} outil(s).`);
