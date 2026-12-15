import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const META_PATH = path.join(ROOT_DIR, 'src/data/fonts-meta.json');
const OUTPUT_PATH = path.join(ROOT_DIR, 'src/data/fonts-popularity.json');

const JSDELIVR_PACKAGE = 'gh/lazywasabi/thai-web-fonts';
const PERIOD = 'month';
const TOP_VERSIONS_COUNT = 5;
const PAGE_LIMIT = 100;
const MAX_PAGES_PER_VERSION = 10;
const MAX_RETRIES = 3;

const NAMESPACE_ALIASES = {
  NotoSansThaiUI: 'NotoSansThai',
};

async function fetchJson(url) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'thai-web-fonts-docs-sync/1.0',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
      }
      return await res.json();
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
  }
  throw lastError;
}

async function fetchVersionFiles(version) {
  const files = [];
  for (let page = 1; page <= MAX_PAGES_PER_VERSION; page++) {
    const url = `https://data.jsdelivr.com/v1/stats/packages/${JSDELIVR_PACKAGE}@${encodeURIComponent(version)}/files?period=${PERIOD}&limit=${PAGE_LIMIT}&page=${page}`;
    const data = await fetchJson(url);
    if (!Array.isArray(data) || data.length === 0) break;
    files.push(...data);
    if (data.length < PAGE_LIMIT) break;
  }
  return files;
}

function extractWoff2Namespace(filePath) {
  if (!filePath.endsWith('.woff2')) return null;
  const match = /^\/fonts\/([^/]+)\//.exec(filePath);
  if (!match) return null;
  const rawNamespace = match[1];
  return NAMESPACE_ALIASES[rawNamespace] ?? rawNamespace;
}

async function main() {
  const metaRaw = await fs.readFile(META_PATH, 'utf8');
  const meta = JSON.parse(metaRaw);
  const knownNamespaces = new Set(Object.keys(meta.fonts ?? {}));

  if (knownNamespaces.size === 0) {
    throw new Error('No fonts found in src/data/fonts-meta.json');
  }

  console.log(`Fetching top ${TOP_VERSIONS_COUNT} versions (${PERIOD})...`);
  const versionsUrl = `https://data.jsdelivr.com/v1/stats/packages/${JSDELIVR_PACKAGE}/versions?period=${PERIOD}`;
  const versionsData = await fetchJson(versionsUrl);

  if (!Array.isArray(versionsData) || versionsData.length === 0) {
    throw new Error('jsDelivr versions API returned empty data');
  }

  const topVersions = versionsData
    .filter((item) => item?.version && typeof item?.hits?.total === 'number')
    .sort((a, b) => b.hits.total - a.hits.total)
    .slice(0, TOP_VERSIONS_COUNT);

  if (topVersions.length === 0) {
    throw new Error('No valid versions found in jsDelivr response');
  }

  const totalScores = new Map();
  for (const ns of knownNamespaces) {
    totalScores.set(ns, 0);
  }

  const versionSummaries = [];

  for (const ver of topVersions) {
    const files = await fetchVersionFiles(ver.version);
    const maxHitsInVersion = new Map();

    for (const file of files) {
      const ns = extractWoff2Namespace(file?.name ?? '');
      if (!ns || !knownNamespaces.has(ns)) continue;
      const hits = typeof file?.hits?.total === 'number' ? file.hits.total : 0;
      const prev = maxHitsInVersion.get(ns) ?? 0;
      if (hits > prev) {
        maxHitsInVersion.set(ns, hits);
      }
    }

    for (const [ns, hits] of maxHitsInVersion) {
      totalScores.set(ns, (totalScores.get(ns) ?? 0) + hits);
    }

    versionSummaries.push({
      version: ver.version,
      hits: ver.hits.total,
      filesScanned: files.length,
    });

    console.log(
      `  @${ver.version}: ${ver.hits.total.toLocaleString()} hits, ${files.length} files scanned`,
    );
  }

  const rankedEntries = Array.from(totalScores.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  const fontsOutput = {};
  let currentRank = 0;
  for (const [ns, score] of rankedEntries) {
    if (score > 0) {
      currentRank += 1;
      fontsOutput[ns] = { score, rank: currentRank };
    } else {
      fontsOutput[ns] = { score: 0, rank: null };
    }
  }

  const output = {
    period: PERIOD,
    updatedAt: new Date().toISOString(),
    versions: versionSummaries,
    fonts: fontsOutput,
  };

  await fs.writeFile(
    OUTPUT_PATH,
    `${JSON.stringify(output, null, 2)}\n`,
    'utf8',
  );

  console.log(`\nSaved ${OUTPUT_PATH}`);
  console.log(
    `Ranked fonts (> 0 hits): ${currentRank} / ${knownNamespaces.size}`,
  );
  console.log('Top 10:');
  for (const [ns, score] of rankedEntries.slice(0, 10)) {
    console.log(`  #${fontsOutput[ns].rank} ${ns}: ${score.toLocaleString()}`);
  }
}

main().catch((err) => {
  console.error('Failed to sync popularity:', err);
  process.exit(1);
});
