import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Las presentaciones se publican dentro de divisioncero.com, en
// /cyberacademy/presentaciones/<slug>/. El índice es la página de Next
// app/cyberacademy/(home)/presentaciones, que lee el mismo decks.json.
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const decks = JSON.parse(readFileSync(join(root, "decks.json"), "utf-8"));

const basePath =
  process.env.PRESENTACIONES_BASE_PATH ?? "/cyberacademy/presentaciones";
const outDir = resolve(
  root,
  process.env.PRESENTACIONES_OUT_DIR ?? "../../out/cyberacademy/presentaciones",
);

const siteUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "https://divisioncero.com";
const ogImage = `${siteUrl}/cyberacademy/og/home/image.png`;

// El PDF de cada presentación lo exporta Slidev con Chrome sin interfaz. El entorno de build de
// Cloudflare (y otros CI) no trae las librerías de sistema que Chrome necesita, así que allí se
// compila sin PDF y el botón «Descargar PDF» no aparece. PRESENTACIONES_PDF=true|false lo fuerza.
const withPdf = process.env.PRESENTACIONES_PDF
  ? process.env.PRESENTACIONES_PDF === "true"
  : !process.env.CI && !process.env.WORKERS_CI;

/**
 * Slidev no permite desactivar el PDF desde la línea de comandos (`--download` solo lo activa y el
 * `download: true` del headmatter manda), así que se compila una copia temporal sin él, en la misma
 * carpeta para que las rutas relativas sigan funcionando.
 */
function entryWithoutPdf(entry) {
  const source = join(root, entry);
  const markdown = readFileSync(source, "utf-8");
  const headmatter = /^---\r?\n[\s\S]*?\r?\n---/.exec(markdown)?.[0];
  if (!headmatter || !/^download:/m.test(headmatter)) return null;
  const tmp = join(dirname(source), `.${basename(source, ".md")}.sin-pdf.md`);
  writeFileSync(
    tmp,
    headmatter.replace(/^download:.*$/m, "download: false") +
      markdown.slice(headmatter.length),
  );
  return tmp;
}

const escapeAttr = (value) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const escapeHtml = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Contenido de los cursos en el repositorio (para enlazar cada deck con su curso).
const contentRoot = resolve(root, "../../content/cyberacademy");

/** Página del curso de la presentación: /cyberacademy/<dominio>/<curso> o la de CyberUsuario. */
function courseUrl(slug) {
  const [prefix, ...rest] = slug.split("-");
  const candidates = [
    [prefix, rest.join("-")],
    ["cyberusuario", slug],
    ["cyberusuario", slug.replace(/^curso-/, "curso-de-")],
  ];
  const match = candidates.find(
    ([section, course]) => course && existsSync(join(contentRoot, section, course)),
  );
  return match ? `${siteUrl}/cyberacademy/${match[0]}/${match[1]}` : null;
}

/**
 * Temario del deck: cada "# Módulo N" va seguido de un "## <tema>" con su nombre.
 * Se ignoran el headmatter y los bloques de código.
 */
function readOutline(entry) {
  const markdown = readFileSync(join(root, entry), "utf-8")
    .replace(/^---\r?\n[\s\S]*?\r?\n---/, "")
    .replace(/```[\s\S]*?```/g, "");
  const lines = markdown.split(/\r?\n/);
  const modules = [];
  for (let i = 0; i < lines.length; i++) {
    const module = /^# (Módulo \d+)\s*$/.exec(lines[i]);
    if (!module) continue;
    const topic = lines.slice(i + 1, i + 4).map((line) => /^## (.+?)(\s*\{.*\})?\s*$/.exec(line)).find(Boolean);
    modules.push(topic ? `${module[1]}: ${topic[1]}` : module[1]);
  }
  const duration = /^duration:\s*(\d+)\s*min/m.exec(readFileSync(join(root, entry), "utf-8"));
  return { modules, minutes: duration ? Number(duration[1]) : null };
}

/**
 * Slidev entrega un <div id="app"></div> vacío: sin JavaScript (como leen GPTBot,
 * ClaudeBot y la mayoría de rastreadores de IA) la página no tiene texto. Se
 * rellena con un resumen estático (título, descripción, temario, enlaces) que Vue
 * reemplaza al montar la presentación, y se agrega un LearningResource. Solo se
 * modifica el index.html que ya existe: no se crean archivos.
 */
function addStaticSummary(deck, deckOut, html) {
  const url = `${siteUrl}${basePath}/${deck.slug}/`;
  const course = courseUrl(deck.slug);
  const { modules, minutes } = readOutline(deck.entry);
  const pdf = readdirSync(deckOut).find((name) => name.endsWith(".pdf"));

  const summary = [
    `<main>`,
    `<h1>${escapeHtml(deck.title)}</h1>`,
    `<p>${escapeHtml(deck.description)}</p>`,
    `<p>Presentación del curso en CyberAcademy de DivisionCero: gratuita y en español${minutes ? `, de unos ${minutes} minutos` : ""}.</p>`,
    modules.length
      ? `<h2>Temario</h2>\n<ol>${modules.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}</ol>`
      : "",
    `<ul>`,
    course ? `<li><a href="${course}">Ver el curso completo</a></li>` : "",
    pdf ? `<li><a href="${basePath}/${deck.slug}/${pdf}">Descargar la presentación en PDF</a></li>` : "",
    `<li><a href="${siteUrl}${basePath}">Todas las presentaciones de CyberAcademy</a></li>`,
    `</ul>`,
    `</main>`,
  ].filter(Boolean).join("\n");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: deck.title,
    description: deck.description,
    url,
    inLanguage: "es",
    learningResourceType: "Presentation",
    isAccessibleForFree: true,
    ...(minutes ? { timeRequired: `PT${minutes}M` } : {}),
    ...(modules.length ? { teaches: modules.map((m) => m.replace(/^Módulo \d+: /, "")) } : {}),
    ...(course ? { isPartOf: { "@type": "Course", name: deck.title, url: course } } : {}),
    provider: {
      "@type": "EducationalOrganization",
      "@id": `${siteUrl}/cyberacademy#organization`,
      name: "CyberAcademy",
      url: `${siteUrl}/cyberacademy`,
    },
    publisher: { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: "DivisionCero" },
  };
  // `<` escapado para que ningún texto cierre el <script> antes de tiempo.
  const ldScript = `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`;

  return html
    .replace('<div id="app"></div>', `<div id="app">\n${summary}\n</div>`)
    .replace("</head>", `${ldScript}\n</head>`);
}

// Slidev ignora `htmlAttrs.lang`, usa el `info` en markdown como description y
// no emite canonical ni og:url; se corrige el <head> generado para SEO.
function fixDeckHead(deck, deckOut) {
  const file = join(deckOut, "index.html");
  const url = `${siteUrl}${basePath}/${deck.slug}/`;
  let html = readFileSync(file, "utf-8");

  html = html.replace(/<html lang="[^"]*"/, '<html lang="es"');
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${escapeAttr(deck.description)}">`,
  );
  html = html.replace(
    /<meta property="(og|twitter):image" content="https:\/\/cover\.sli\.dev">/g,
    `<meta property="$1:image" content="${ogImage}">`,
  );
  if (!html.includes('property="og:image"')) {
    html = html.replace(
      "</head>",
      `<meta property="og:image" content="${ogImage}">\n</head>`,
    );
  }

  const extra = [
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="CyberAcademy">`,
    `<meta property="og:locale" content="es_419">`,
    deck.noindex ? `<meta name="robots" content="noindex, follow">` : "",
  ].filter(Boolean);
  html = html.replace("</head>", `${extra.join("\n")}\n</head>`);
  if (!deck.noindex) html = addStaticSummary(deck, deckOut, html);

  writeFileSync(file, html);
}

mkdirSync(outDir, { recursive: true });

for (const deck of decks) {
  const deckOut = join(outDir, deck.slug);
  rmSync(deckOut, { recursive: true, force: true });
  console.log(
    `\n▲ Building "${deck.title}" (${deck.entry})${withPdf ? "" : " sin PDF"}`,
  );
  const tmpEntry = withPdf ? null : entryWithoutPdf(deck.entry);
  try {
    execFileSync(
      "pnpm",
      [
        "exec",
        "slidev",
        "build",
        tmpEntry ?? deck.entry,
        "--out",
        deckOut,
        "--base",
        `${basePath}/${deck.slug}/`,
        "--router-mode",
        "hash",
      ],
      { cwd: root, stdio: "inherit" },
    );
  } finally {
    if (tmpEntry) rmSync(tmpEntry, { force: true });
  }
  fixDeckHead(deck, deckOut);
}

console.log(
  `\n✓ ${decks.length} presentación(es) en ${outDir}${withPdf ? "" : " (sin PDF)"}`,
);
