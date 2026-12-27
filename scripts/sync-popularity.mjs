import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const META_PATH = path.join(ROOT_DIR, 'src/data/fonts-meta.json');
const OUTPUT_PATH = path.join(ROOT_DIR, 'src/data/fonts-popularity.json');

const JSDELIVR_PACKAGE = 'gh/lazywasabi/thai-web-fonts';
const PERIOD = 'month';
const TOP_VERSIONS_COUNT = 10;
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

function parseWoff2File(filePath) {
  if (!filePath.endsWith('.woff2')) return null;
  const match = /^\/fonts\/([^/]+)\/(.+)$/.exec(filePath);
  if (!match) return null;
  const rawNamespace = match[1];
  const namespace = NAMESPACE_ALIASES[rawNamespace] ?? rawNamespace;
  const relPath = match[2];

  if (relPath.startsWith('var/')) {
    // Group upright & italic of the same axis (e.g. [wght]) together via max,
    // while summing across distinct axes (e.g. [wght] vs [wdth,wght]).
    const axisMatch = /\[([^\]]+)\]\.woff2$/.exec(relPath);
    return {
      namespace,
      mode: 'variable',
      axis: axisMatch ? axisMatch[1] : 'default',
    };
  }

  return {
    namespace,
    mode: 'static',
    axis: null,
  };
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
  const scoreBreakdowns = new Map();
  for (const ns of knownNamespaces) {
    totalScores.set(ns, 0);
    scoreBreakdowns.set(ns, { static: 0, variable: 0 });
  }

  const versionSummaries = [];

  for (const ver of topVersions) {
    const files = await fetchVersionFiles(ver.version);
    // Within each version, estimate pageviews per mutually-exclusive delivery mode:
    // - Static: max hits across weights/styles (sites typically load multiple weights together)
    // - Variable: max hits per axis (upright + italic load together), summed across distinct axes
    // Then sum static + variable because a site uses either static or variable, not both.
    const staticMaxInVersion = new Map();
    const variableAxisMaxInVersion = new Map();

    for (const file of files) {
      const parsed = parseWoff2File(file?.name ?? '');
      if (!parsed || !knownNamespaces.has(parsed.namespace)) continue;
      const hits = typeof file?.hits?.total === 'number' ? file.hits.total : 0;

      if (parsed.mode === 'static') {
        const prev = staticMaxInVersion.get(parsed.namespace) ?? 0;
        if (hits > prev) {
          staticMaxInVersion.set(parsed.namespace, hits);
        }
      } else {
        let axisMap = variableAxisMaxInVersion.get(parsed.namespace);
        if (!axisMap) {
          axisMap = new Map();
          variableAxisMaxInVersion.set(parsed.namespace, axisMap);
        }
        const prev = axisMap.get(parsed.axis) ?? 0;
        if (hits > prev) {
          axisMap.set(parsed.axis, hits);
        }
      }
    }

    for (const ns of knownNamespaces) {
      const staticHits = staticMaxInVersion.get(ns) ?? 0;
      let variableHits = 0;
      const axisMap = variableAxisMaxInVersion.get(ns);
      if (axisMap) {
        for (const hits of axisMap.values()) {
          variableHits += hits;
        }
      }
      if (staticHits > 0 || variableHits > 0) {
        totalScores.set(
          ns,
          (totalScores.get(ns) ?? 0) + staticHits + variableHits,
        );
        const breakdown = scoreBreakdowns.get(ns);
        breakdown.static += staticHits;
        breakdown.variable += variableHits;
      }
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
    const { static: s, variable: v } = scoreBreakdowns.get(ns);
    const detail =
      v > 0
        ? ` (static: ${s.toLocaleString()}, var: ${v.toLocaleString()})`
        : '';
    console.log(
      `  #${fontsOutput[ns].rank} ${ns}: ${score.toLocaleString()}${detail}`,
    );
  }
}

main().catch((err) => {
  console.error('Failed to sync popularity:', err);
  process.exit(1);
});
