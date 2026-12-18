#!/usr/bin/env node
/**
 * Sync font metadata and extract Unicode glyph codepoints for Thai Web Fonts.
 *
 * Reads:
 *   - Local `thai-web-fonts` repo (via --repo, TWF_REPO env var, or ~/Projects/thai-web-fonts)
 *   - Or shallow-clones https://github.com/lazywasabi/thai-web-fonts.git into a
 *     temporary directory (automatically deleted when finished) if no local repo is found
 *   - https://thaiwebfonts-files.wayla.app/fonts/MiSansThaiVF.woff2 (for MiSansThai)
 *
 * Outputs:
 *   - src/data/fonts-meta.json
 *   - public/data/glyphs/<Namespace>.json
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import * as fontkit from 'fontkit';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_ROOT = path.resolve(__dirname, '..');
const DEFAULT_LOCAL_REPO = path.join(
  os.homedir(),
  'Projects',
  'thai-web-fonts',
);
const DEFAULT_REPO_URL = 'https://github.com/lazywasabi/thai-web-fonts.git';

const META_OUT = path.join(DOCS_ROOT, 'src', 'data', 'fonts-meta.json');
const GLYPHS_OUT_DIR = path.join(DOCS_ROOT, 'public', 'data', 'glyphs');
const FONTS_CONTENT_DIR = path.join(DOCS_ROOT, 'src', 'content', 'fonts');

function stripQuotes(value) {
  return value.trim().replace(/^['"]|['"]$/g, '');
}

/** Read external fonts with `previewUrl` (string or YAML list) from src/content/fonts/*.md frontmatter. */
async function readExternalFonts() {
  const entries = await fs.readdir(FONTS_CONTENT_DIR, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const raw = await fs.readFile(
      path.join(FONTS_CONTENT_DIR, entry.name),
      'utf8',
    );
    const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fmMatch) continue;
    const fm = fmMatch[1];
    if (!/^\s*external:\s*true\s*$/m.test(fm)) continue;

    const nsMatch = fm.match(/^\s*namespace:\s*(.+?)\s*$/m);
    if (!nsMatch) continue;
    const namespace = stripQuotes(nsMatch[1]);

    const previewUrls = [];
    const singleMatch = fm.match(/^[ \t]*previewUrl:[ \t]*(\S.+?)[ \t]*$/m);
    if (singleMatch) {
      previewUrls.push(stripQuotes(singleMatch[1]));
    } else {
      const listMatch = fm.match(
        /^([ \t]*)previewUrl:\s*\r?\n((?:\1[ \t]+-\s+.+\r?\n?)+)/m,
      );
      if (listMatch) {
        for (const line of listMatch[2].split(/\r?\n/)) {
          const itemMatch = line.match(/^\s*-\s+(.+?)\s*$/);
          if (itemMatch) previewUrls.push(stripQuotes(itemMatch[1]));
        }
      }
    }

    if (previewUrls.length === 0) continue;
    results.push({ namespace, previewUrls });
  }

  return results.sort((a, b) => compareAscii(a.namespace, b.namespace));
}

const TWF_VERSION = '7.10.0';
const TWF_VERSION_MINOR = '7.10';
const TWF_VERSION_MAJOR = '7';

function compareAscii(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Extract sorted unique Unicode codepoints from a WOFF2 buffer. */
function extractCodepoints(buffer) {
  const font = fontkit.create(buffer);
  const codepoints = new Set();
  for (const cp of font.characterSet) {
    if (Number.isInteger(cp) && cp >= 0) {
      codepoints.add(cp);
    }
  }
  return Array.from(codepoints).sort((a, b) => a - b);
}

async function isFile(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile();
  } catch {
    return false;
  }
}

async function isDirectory(dirPath) {
  try {
    const stat = await fs.stat(dirPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

async function listSortedWoff2(dirPath) {
  if (!(await isDirectory(dirPath))) return [];
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.woff2'))
    .map((entry) => entry.name)
    .sort(compareAscii);
}

/** Pick the best representative WOFF2 file for glyph extraction. */
async function pickPrimaryWoff2(fontDir, namespace) {
  const candidates = [
    path.join(fontDir, `${namespace}-Regular.woff2`),
    path.join(fontDir, `${namespace}.woff2`),
    path.join(fontDir, 'var', `${namespace}[wght].woff2`),
    path.join(fontDir, 'var', `${namespace}[wdth,wght].woff2`),
  ];

  for (const candidate of candidates) {
    if (await isFile(candidate)) {
      return candidate;
    }
  }

  const rootWoff2 = await listSortedWoff2(fontDir);
  if (rootWoff2.length > 0) {
    return path.join(fontDir, rootWoff2[0]);
  }

  const varDir = path.join(fontDir, 'var');
  const varWoff2 = await listSortedWoff2(varDir);
  if (varWoff2.length > 0) {
    return path.join(varDir, varWoff2[0]);
  }

  return null;
}

/** List all .woff2 files relative to fontDir, root files first then var/. */
async function listWoff2Files(fontDir) {
  const rootFiles = await listSortedWoff2(fontDir);
  const varFiles = await listSortedWoff2(path.join(fontDir, 'var'));
  return [...rootFiles, ...varFiles.map((name) => `var/${name}`)];
}

async function withFontsDir({ repoPath, forceRemote, repoUrl, ref }, fn) {
  if (!forceRemote) {
    const envRepo = process.env.TWF_REPO;
    const candidate = repoPath || envRepo || DEFAULT_LOCAL_REPO;
    const fontsDir = path.join(candidate, 'fonts');
    if (await isDirectory(fontsDir)) {
      console.log(`Using local Thai Web Fonts repo: ${candidate}`);
      return await fn(fontsDir);
    }
    if (repoPath || envRepo) {
      throw new Error(
        `Thai Web Fonts fonts directory not found at ${fontsDir}`,
      );
    }
  }

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'thai-web-fonts-'));
  try {
    const cloneDir = path.join(tmpDir, 'thai-web-fonts');
    const args = ['clone', '--depth', '1'];
    if (ref) {
      args.push('--branch', ref);
    }
    args.push(repoUrl, cloneDir);

    console.log(
      `Cloning ${repoUrl} (${ref || 'default branch'}) into temporary directory...`,
    );
    try {
      execFileSync('git', args, { stdio: 'inherit' });
    } catch (err) {
      if (err?.code === 'ENOENT') {
        throw new Error(
          'git is required to clone from GitHub when no local repo is available.',
        );
      }
      throw new Error(
        `Failed to clone ${repoUrl} (exit code ${err?.status ?? 'unknown'}).`,
      );
    }

    const fontsDir = path.join(cloneDir, 'fonts');
    if (!(await isDirectory(fontsDir))) {
      throw new Error(
        `Cloned repository does not contain a fonts/ directory: ${fontsDir}`,
      );
    }
    return await fn(fontsDir);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

async function fetchBuffer(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'thai-web-fonts-sync/1.0' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

function printHelp() {
  console.log(`Usage: node scripts/sync-fonts.mjs [options]

Sync font file lists and glyph codepoints for Thai Web Fonts.

Options:
  --repo <path>      Path to local thai-web-fonts repo (default: $TWF_REPO or ${DEFAULT_LOCAL_REPO})
  --remote           Clone from GitHub into a temporary directory even if a local repo exists
  --repo-url <url>   GitHub repository URL to clone (default: ${DEFAULT_REPO_URL})
  --ref <ref>        Git branch or tag to clone when fetching from GitHub
  -h, --help         Show this help message`);
}

function parseCliArgs() {
  const { values } = parseArgs({
    options: {
      repo: { type: 'string' },
      remote: { type: 'boolean', default: false },
      'repo-url': { type: 'string', default: DEFAULT_REPO_URL },
      ref: { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  });

  if (values.help) {
    printHelp();
    process.exit(0);
  }

  return {
    repoPath: values.repo ? path.resolve(values.repo) : null,
    forceRemote: values.remote,
    repoUrl: values['repo-url'],
    ref: values.ref ?? null,
  };
}

async function writeGlyphJson(namespace, codepoints) {
  const glyphFile = path.join(GLYPHS_OUT_DIR, `${namespace}.json`);
  const payload = JSON.stringify({
    namespace,
    total: codepoints.length,
    codepoints,
  });
  await fs.writeFile(glyphFile, payload, 'utf8');
}

async function main() {
  const args = parseCliArgs();

  await fs.mkdir(path.dirname(META_OUT), { recursive: true });
  await fs.mkdir(GLYPHS_OUT_DIR, { recursive: true });

  const fontsMeta = {};
  let count = 0;

  await withFontsDir(args, async (twfFontsDir) => {
    const entries = await fs.readdir(twfFontsDir, { withFileTypes: true });
    const fontDirs = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort(compareAscii);

    for (const namespace of fontDirs) {
      const fontDir = path.join(twfFontsDir, namespace);
      const woff2Files = await listWoff2Files(fontDir);
      fontsMeta[namespace] = { files: woff2Files };

      const primary = await pickPrimaryWoff2(fontDir, namespace);
      if (!primary) {
        console.log(`[WARN] No .woff2 found for ${namespace}`);
        continue;
      }

      const buffer = await fs.readFile(primary);
      const codepoints = extractCodepoints(buffer);
      await writeGlyphJson(namespace, codepoints);
      count += 1;
      console.log(
        `  ${namespace}: ${woff2Files.length} woff2, ${codepoints.length} glyphs`,
      );
    }
  });

  // External fonts (configured via `external: true` and `previewUrl` in frontmatter)
  const externalFonts = await readExternalFonts();
  for (const { namespace, previewUrls } of externalFonts) {
    try {
      const mergedSet = new Set();
      for (const url of previewUrls) {
        console.log(`Fetching ${namespace} from ${url} ...`);
        const buf = await fetchBuffer(url);
        for (const cp of extractCodepoints(buf)) {
          mergedSet.add(cp);
        }
      }
      const mergedCps = Array.from(mergedSet).sort((a, b) => a - b);
      await writeGlyphJson(namespace, mergedCps);
      console.log(
        `  ${namespace} (external, ${previewUrls.length} file${previewUrls.length > 1 ? 's' : ''}): ${mergedCps.length} unique glyphs`,
      );
    } catch (err) {
      const existingGlyphPath = path.join(GLYPHS_OUT_DIR, `${namespace}.json`);
      try {
        await fs.access(existingGlyphPath);
        console.warn(
          `[WARN] Could not fetch previewUrl for ${namespace} (${err instanceof Error ? err.message : err}); keeping existing ${namespace}.json`,
        );
      } catch {
        throw err;
      }
    }

    fontsMeta[namespace] = { files: [] };
    count += 1;
  }

  const sortedFonts = {};
  for (const namespace of Object.keys(fontsMeta).sort(compareAscii)) {
    sortedFonts[namespace] = fontsMeta[namespace];
  }

  const metaPayload = {
    twfVersion: TWF_VERSION,
    twfVersionMinor: TWF_VERSION_MINOR,
    twfVersionMajor: TWF_VERSION_MAJOR,
    fonts: sortedFonts,
  };

  await fs.writeFile(
    META_OUT,
    `${JSON.stringify(metaPayload, null, 2)}\n`,
    'utf8',
  );
  console.log(`\nDone! Generated metadata and glyphs for ${count} fonts.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
