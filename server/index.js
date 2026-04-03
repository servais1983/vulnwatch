require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cron = require("node-cron");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3001;
const DB_FILE = path.join(__dirname, "../data/vulns.db");
const NVD_API_KEY = process.env.NVD_API_KEY || "";
const NVD_RESULTS = parseInt(process.env.NVD_RESULTS_PER_PAGE) || 50;

app.use(cors());
app.use(express.json());

// ─── Serve React build in production ──────────────────────────────────────────
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../client/dist")));
}

// ─── Database ─────────────────────────────────────────────────────────────────
let cache = { lastUpdate: null, nvd: [], ccb: [], circl: [], stats: {} };
let db;

function initDb() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  db = new Database(DB_FILE);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS vulnerabilities (
      id          TEXT PRIMARY KEY,
      source      TEXT NOT NULL,
      published   TEXT,
      modified    TEXT,
      score       REAL,
      severity    TEXT,
      title       TEXT,
      description TEXT,
      cwe         TEXT,
      refs        TEXT,
      affected    TEXT,
      url         TEXT,
      lang        TEXT,
      fetched_at  TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS meta (
      key   TEXT PRIMARY KEY,
      value TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_source   ON vulnerabilities(source);
    CREATE INDEX IF NOT EXISTS idx_severity ON vulnerabilities(severity);
    CREATE INDEX IF NOT EXISTS idx_published ON vulnerabilities(published DESC);
  `);
  console.log("[DB] SQLite initialised →", DB_FILE);
}

function loadFromDb() {
  const rows = db.prepare("SELECT * FROM vulnerabilities").all();
  const hydrate = (row) => {
    const { refs, fetched_at, ...rest } = row;
    return {
      ...rest,
      score:      rest.score ?? null,
      references: JSON.parse(refs || "[]"),
      affected:   JSON.parse(rest.affected || "[]"),
    };
  };
  const all = rows.map(hydrate);

  cache.nvd   = all.filter((v) => v.source === "NIST NVD");
  cache.ccb   = all.filter((v) => !["NIST NVD", "CIRCL"].includes(v.source));
  cache.circl = all.filter((v) => v.source === "CIRCL");

  const lastUpdateRow = db.prepare("SELECT value FROM meta WHERE key = 'lastUpdate'").get();
  cache.lastUpdate = lastUpdateRow?.value || null;

  if (all.length > 0) cache.stats = calcStats(cache.nvd, cache.ccb, cache.circl);

  console.log(
    `[DB] Loaded ${cache.nvd.length} NVD + ${cache.ccb.length} EU CERTs + ${cache.circl.length} CIRCL`
  );
}

function saveToDb() {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO vulnerabilities
      (id, source, published, modified, score, severity, title, description, cwe, refs, affected, url, lang, fetched_at)
    VALUES
      (@id, @source, @published, @modified, @score, @severity, @title, @description, @cwe, @refs, @affected, @url, @lang, datetime('now'))
  `);

  const insertAll = db.transaction((items) => {
    for (const v of items) {
      stmt.run({
        id:          v.id,
        source:      v.source,
        published:   v.published   || null,
        modified:    v.modified    || null,
        score:       v.score       ?? null,
        severity:    v.severity    || "UNKNOWN",
        title:       v.title       || v.id,
        description: v.description || null,
        cwe:         v.cwe         || null,
        refs:        JSON.stringify(v.references || []),
        affected:    JSON.stringify(v.affected   || []),
        url:         v.url         || null,
        lang:        v.lang        || null,
      });
    }
  });

  const all = [...cache.nvd, ...cache.ccb, ...cache.circl];
  insertAll(all);
  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('lastUpdate', ?)").run(cache.lastUpdate);
  console.log(`[DB] ✓ ${all.length} entries saved`);
}

// ─── NIST NVD Fetcher ──────────────────────────────────────────────────────────
async function fetchNVD() {
  console.log("[NVD] Fetching latest CVEs...");
  const headers = {};
  if (NVD_API_KEY) headers["apiKey"] = NVD_API_KEY;

  // Last 7 days window
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);

  const fmt = (d) => d.toISOString().replace(/\.\d{3}Z$/, ".000");

  try {
    const resp = await axios.get("https://services.nvd.nist.gov/rest/json/cves/2.0", {
      headers,
      params: {
        pubStartDate: fmt(startDate),
        pubEndDate: fmt(endDate),
        resultsPerPage: NVD_RESULTS,
        startIndex: 0,
      },
      timeout: 30000,
    });

    const vulns = (resp.data.vulnerabilities || []).map((v) => {
      const cve = v.cve;
      const metrics =
        cve.metrics?.cvssMetricV31?.[0] ||
        cve.metrics?.cvssMetricV30?.[0] ||
        cve.metrics?.cvssMetricV2?.[0];
      const score = metrics?.cvssData?.baseScore ?? null;
      const severity = metrics?.cvssData?.baseSeverity || metrics?.baseSeverity || scoreToCriticality(score);
      const desc =
        cve.descriptions?.find((d) => d.lang === "en")?.value || "No description available";
      const cwe =
        cve.weaknesses?.[0]?.description?.find((d) => d.lang === "en")?.value || null;
      const refs = (cve.references || []).slice(0, 3).map((r) => r.url);
      const affected = (cve.configurations || [])
        .flatMap((c) => c.nodes || [])
        .flatMap((n) => n.cpeMatch || [])
        .slice(0, 5)
        .map((c) => c.criteria?.split(":")?.[4] || "")
        .filter(Boolean);

      return {
        id: cve.id,
        source: "NIST NVD",
        published: cve.published,
        modified: cve.lastModified,
        score,
        severity: severity?.toUpperCase() || "UNKNOWN",
        description: desc,
        cwe,
        references: refs,
        affected: [...new Set(affected)],
        url: `https://nvd.nist.gov/vuln/detail/${cve.id}`,
      };
    });

    console.log(`[NVD] ✓ ${vulns.length} CVEs fetched`);
    return vulns;
  } catch (e) {
    console.error("[NVD] Fetch error:", e.message);
    return cache.nvd || [];
  }
}

function scoreToCriticality(score) {
  if (!score) return "UNKNOWN";
  if (score >= 9.0) return "CRITICAL";
  if (score >= 7.0) return "HIGH";
  if (score >= 4.0) return "MEDIUM";
  return "LOW";
}

// ─── European CERT RSS/Atom Fetcher ───────────────────────────────────────────

// Regex-based RSS/Atom parser — handles HTML-in-RSS, bare attributes, broken XML
function parseRssRegex(xml) {
  const items = [];

  // RSS 2.0 / RDF: <item>...</item>
  const itemRe = /<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi;
  let m;
  while ((m = itemRe.exec(xml)) !== null) {
    const b = m[0];
    items.push({
      title:       rssTagText(b, "title"),
      description: rssTagText(b, "description") || rssTagText(b, "summary"),
      link:        rssTagText(b, "link") || rssAttrHref(b) || rssTagText(b, "guid"),
      pubDate:     rssTagText(b, "pubDate") || rssTagText(b, "dc:date") || rssTagText(b, "updated"),
    });
  }

  // Atom: <entry>...</entry>
  if (items.length === 0) {
    const entryRe = /<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi;
    while ((m = entryRe.exec(xml)) !== null) {
      const b = m[0];
      items.push({
        title:       rssTagText(b, "title"),
        description: rssTagText(b, "content") || rssTagText(b, "summary"),
        link:        rssAttrHref(b) || rssTagText(b, "id"),
        pubDate:     rssTagText(b, "updated") || rssTagText(b, "published"),
      });
    }
  }

  return items;
}

function rssTagText(xml, tag) {
  // Handle CDATA
  const cdata = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`, "i");
  let m = xml.match(cdata);
  if (m) return m[1].trim();
  // Normal
  const re = new RegExp(`<${tag}[^>]*>([^<]*)<\\/${tag}>`, "i");
  m = xml.match(re);
  return m ? cleanHtml(m[1]).trim() : "";
}

function rssAttrHref(xml) {
  const m = xml.match(/<link[^>]+href=["']([^"']+)["']/i);
  return m ? m[1] : "";
}

async function fetchCCB() {
  console.log("[EU-CERTS] Fetching European CERT advisories...");
  const feeds = [
    { name: "ANSSI / CERT-FR",  url: "https://www.cert.ssi.gouv.fr/feed/",              lang: "fr", source: "ANSSI / CERT-FR" },
    { name: "NCSC-NL",          url: "https://advisories.ncsc.nl/rss/advisories",        lang: "nl", source: "NCSC-NL"         },
    { name: "ENISA",            url: "https://www.enisa.europa.eu/rss.xml",              lang: "en", source: "ENISA"            },
    { name: "CISA Alerts",      url: "https://www.cisa.gov/uscert/ncas/alerts.xml",      lang: "en", source: "CISA"             },
  ];

  const results = [];

  for (const feed of feeds) {
    try {
      const reqOpts = {
        timeout: 15000,
        headers: { "User-Agent": "CSIRT-VulnDashboard/1.0" },
        responseType: "text",
      };

      const resp = await axios.get(feed.url, reqOpts);
      const xmlText = typeof resp.data === "string" ? resp.data : String(resp.data);

      // Use regex-based parser — immune to malformed HTML inside RSS
      const arr = parseRssRegex(xmlText);

      for (const item of arr) {
        const title = item.title || "";
        const desc = item.description || item.summary || "";
        const link = item.link || item.guid || "";
        const pubDate = item.pubDate || item["dc:date"] || null;
        const severity = extractCCBSeverity(title + " " + desc);
        const prefix = feed.source.replace(/[\s/]/g, "-");

        results.push({
          id: `${prefix}-${Buffer.from(link || title).toString("base64").slice(0, 12)}`,
          source: feed.source,
          published: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
          modified: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
          score: null,
          severity,
          description: cleanHtml(desc).slice(0, 500),
          title,
          cwe: null,
          references: [link].filter(Boolean),
          affected: extractAffected(title + " " + desc),
          url: link,
          lang: feed.lang,
        });
      }

      console.log(`[EU-CERTS] ✓ ${arr.length} items from ${feed.name}`);
    } catch (e) {
      console.error(`[EU-CERTS] Error fetching ${feed.name}:`, e.message);
    }
  }

  // Deduplicate by URL
  const seen = new Set();
  return results.filter((r) => {
    if (seen.has(r.url)) return false;
    seen.add(r.url);
    return true;
  });
}

// ─── CIRCL CVE API Fetcher ─────────────────────────────────────────────────────
async function fetchCIRCL() {
  console.log("[CIRCL] Fetching CIRCL CVE data...");
  try {
    const resp = await axios.get("https://cve.circl.lu/api/last/50", {
      timeout: 20000,
      headers: { "User-Agent": "CSIRT-VulnDashboard/1.0" },
    });

    const items = Array.isArray(resp.data) ? resp.data : [];
    const vulns = items
      .filter((v) => v?.cveMetadata?.cveId) // CVE 5.0 format
      .map((v) => {
        const meta = v.cveMetadata;
        const cna  = v.containers?.cna || {};

        const cveId = meta.cveId;
        const desc  = (cna.descriptions || []).find((d) => d.lang === "en")?.value
          || (cna.descriptions || [])[0]?.value
          || "No description available";

        // Extract CVSS from metrics (cvssV3_1, cvssV3_0, cvssV2_0)
        const metrics = cna.metrics || [];
        let score = null;
        let severity = "UNKNOWN";
        for (const m of metrics) {
          const cv = m.cvssV3_1 || m.cvssV3_0 || m.cvssV4_0 || m.cvssV2_0;
          if (cv?.baseScore != null) {
            score = cv.baseScore;
            severity = cv.baseSeverity || scoreToCriticality(score);
            break;
          }
        }

        // CWE
        const cwe = (cna.problemTypes || [])
          .flatMap((p) => p.descriptions || [])
          .find((d) => d.cweId)?.cweId || null;

        // References
        const refs = (cna.references || []).slice(0, 3).map((r) => r.url).filter(Boolean);

        // Affected vendors from products
        const affected = (cna.affected || [])
          .slice(0, 5)
          .map((a) => a.vendor || a.product || "")
          .filter(Boolean);

        return {
          id:          cveId,
          source:      "CIRCL",
          published:   meta.datePublished ? new Date(meta.datePublished).toISOString() : new Date().toISOString(),
          modified:    meta.dateUpdated   ? new Date(meta.dateUpdated).toISOString()   : new Date().toISOString(),
          score,
          severity:    (severity || "UNKNOWN").toUpperCase(),
          description: desc.slice(0, 500),
          title:       cveId,
          cwe,
          references:  refs,
          affected:    [...new Set(affected)],
          url:         `https://cve.circl.lu/cve/${cveId}`,
        };
      });

    console.log(`[CIRCL] ✓ ${vulns.length} CVEs fetched`);
    return vulns;
  } catch (e) {
    console.error("[CIRCL] Fetch error:", e.message);
    return cache.circl || [];
  }
}

function extractCCBSeverity(text) {
  const t = text.toLowerCase();
  if (t.includes("critical") || t.includes("critique") || t.includes("extrêmement")) return "CRITICAL";
  if (t.includes("high") || t.includes("élevé") || t.includes("important")) return "HIGH";
  if (t.includes("medium") || t.includes("moyen") || t.includes("modéré")) return "MEDIUM";
  if (t.includes("low") || t.includes("faible")) return "LOW";
  return "INFO";
}

function extractAffected(text) {
  const vendors = [
    "Microsoft","Windows","Linux","Cisco","Apache","VMware","Fortinet","Palo Alto",
    "Juniper","Adobe","Oracle","SAP","Atlassian","GitLab","GitHub","F5","Ivanti",
    "Citrix","SolarWinds","MOVEit","Chrome","Firefox","iOS","Android","macOS",
  ];
  return vendors.filter((v) => text.toLowerCase().includes(v.toLowerCase())).slice(0, 5);
}

function cleanHtml(html) {
  return (html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

// ─── Stats Calculator ──────────────────────────────────────────────────────────
function calcStats(nvd, ccb, circl = []) {
  const all = [...nvd, ...ccb, ...circl];
  const bySev = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, UNKNOWN: 0, INFO: 0 };
  for (const v of all) bySev[v.severity] = (bySev[v.severity] || 0) + 1;

  const today = new Date().toDateString();
  const todayCount = all.filter((v) => new Date(v.published).toDateString() === today).length;

  const topAffected = {};
  for (const v of all) {
    for (const a of v.affected || []) {
      topAffected[a] = (topAffected[a] || 0) + 1;
    }
  }
  const topVendors = Object.entries(topAffected)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  const avgScore =
    nvd.filter((v) => v.score).reduce((s, v) => s + v.score, 0) /
    (nvd.filter((v) => v.score).length || 1);

  return {
    total: all.length,
    nvdCount: nvd.length,
    ccbCount: ccb.length,
    circlCount: circl.length,
    todayCount,
    bySeverity: bySev,
    topVendors,
    avgCvssScore: Math.round(avgScore * 10) / 10,
    criticalHighCount: (bySev.CRITICAL || 0) + (bySev.HIGH || 0),
  };
}

// ─── Main Refresh ──────────────────────────────────────────────────────────────
async function refreshAll() {
  console.log("\n[Refresh] Starting full vulnerability refresh...");
  const [nvd, ccb, circl] = await Promise.all([fetchNVD(), fetchCCB(), fetchCIRCL()]);
  cache = {
    lastUpdate: new Date().toISOString(),
    nvd,
    ccb,
    circl,
    stats: calcStats(nvd, ccb, circl),
  };
  saveToDb();
  console.log(
    `[Refresh] ✓ Done — ${nvd.length} NVD + ${ccb.length} EU-CERTS + ${circl.length} CIRCL — ${cache.stats.total} total\n`
  );
}

// ─── API Routes ────────────────────────────────────────────────────────────────
app.get("/api/status", (req, res) => {
  res.json({
    status: "ok",
    lastUpdate: cache.lastUpdate,
    counts: { nvd: cache.nvd.length, ccb: cache.ccb.length, circl: (cache.circl || []).length },
  });
});

app.get("/api/stats", (req, res) => {
  res.json(cache.stats);
});

app.get("/api/vulnerabilities", (req, res) => {
  const { source, severity, search, sort = "published", page = 1, limit = 25 } = req.query;

  // Deduplicate CIRCL against NVD (both are CVE-based, overlap is common)
  const nvdIds = new Set(cache.nvd.map((v) => v.id));
  const circlUnique = (cache.circl || []).filter((v) => !nvdIds.has(v.id));

  let all = [...cache.nvd, ...cache.ccb, ...circlUnique];

  if (source && source !== "all") {
    if (source === "nvd") all = all.filter((v) => v.source === "NIST NVD");
    else if (source === "circl") all = all.filter((v) => v.source === "CIRCL");
    else all = all.filter((v) => !["NIST NVD", "CIRCL"].includes(v.source)); // tous les CERTs européens
  }
  if (severity && severity !== "all") {
    all = all.filter((v) => v.severity === severity.toUpperCase());
  }
  if (search) {
    const q = search.toLowerCase();
    all = all.filter(
      (v) =>
        v.id?.toLowerCase().includes(q) ||
        v.description?.toLowerCase().includes(q) ||
        v.title?.toLowerCase().includes(q) ||
        v.affected?.some((a) => a.toLowerCase().includes(q))
    );
  }

  // Sort
  all.sort((a, b) => {
    if (sort === "score") return (b.score || 0) - (a.score || 0);
    if (sort === "severity") {
      const order = { CRITICAL: 5, HIGH: 4, MEDIUM: 3, LOW: 2, INFO: 1, UNKNOWN: 0 };
      return (order[b.severity] || 0) - (order[a.severity] || 0);
    }
    return new Date(b.published) - new Date(a.published);
  });

  const total = all.length;
  const pageNum = parseInt(page);
  const lim = parseInt(limit);
  const paginated = all.slice((pageNum - 1) * lim, pageNum * lim);

  res.json({ data: paginated, total, page: pageNum, pages: Math.ceil(total / lim) });
});

app.post("/api/refresh", async (req, res) => {
  res.json({ message: "Refresh started" });
  refreshAll();
});

app.get("/api/lastupdate", (req, res) => {
  res.json({ lastUpdate: cache.lastUpdate });
});

// Catch-all for React in production
if (process.env.NODE_ENV === "production") {
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../client/dist/index.html"));
  });
}

// ─── Cron Scheduler ───────────────────────────────────────────────────────────
const cronSchedule = process.env.CRON_SCHEDULE || "0 0 * * *";
cron.schedule(cronSchedule, () => {
  console.log(`[Cron] Triggered at ${new Date().toISOString()}`);
  refreshAll();
});

// ─── Boot ──────────────────────────────────────────────────────────────────────
app.listen(PORT, async () => {
  console.log(`\n╔══════════════════════════════════════════╗`);
  console.log(`║  VULN DASHBOARD — Server on :${PORT}       ║`);
  console.log(`║  Cron: ${cronSchedule.padEnd(32)}║`);
  console.log(`╚══════════════════════════════════════════╝\n`);
  initDb();
  loadFromDb();
  if (!cache.lastUpdate) {
    console.log("[Boot] No data in DB — fetching now...");
    await refreshAll();
  } else {
    console.log(`[Boot] Using DB data — last update: ${cache.lastUpdate}`);
  }
});
