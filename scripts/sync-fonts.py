#!/usr/bin/env python3
"""
Sync font metadata and extract Unicode glyph codepoints for Thai Web Fonts.

Reads:
  - Local `thai-web-fonts` repo (via --repo, TWF_REPO env var, or ~/Projects/thai-web-fonts)
  - Or shallow-clones https://github.com/lazywasabi/thai-web-fonts.git into a
    temporary directory (automatically deleted when finished) if no local repo is found
  - https://thaiwebfonts-files.pages.dev/fonts/MiSansThaiVF.woff2 (for MiSansThai)

Outputs:
  - src/data/fonts-meta.json
  - public/data/glyphs/<Namespace>.json
"""

from __future__ import annotations

import argparse
from contextlib import contextmanager
import io
import json
import os
import subprocess
import tempfile
import urllib.request
from pathlib import Path
from typing import Iterator
from fontTools.ttLib import TTFont

DOCS_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_LOCAL_REPO = Path.home() / "Projects" / "thai-web-fonts"
DEFAULT_REPO_URL = "https://github.com/lazywasabi/thai-web-fonts.git"

META_OUT = DOCS_ROOT / "src" / "data" / "fonts-meta.json"
GLYPHS_OUT_DIR = DOCS_ROOT / "public" / "data" / "glyphs"

MISANS_VF_URL = "https://thaiwebfonts-files.pages.dev/fonts/MiSansThaiVF.woff2"
MISANS_LATIN_VF_URL = "https://thaiwebfonts-files.pages.dev/fonts/MiSansLatinVF.woff2"

TWF_VERSION = "7.7.1"
TWF_VERSION_MINOR = "7.7"
TWF_VERSION_MAJOR = "7"


def extract_codepoints(font_source: Path | io.BytesIO) -> list[int]:
    """Extract sorted unique Unicode codepoints from a WOFF2 font."""
    with TTFont(font_source) as tt:
        cmap = tt.getBestCmap()
        if not cmap:
            return []
        return sorted(cp for cp in cmap.keys() if isinstance(cp, int) and cp >= 0)


def pick_primary_woff2(font_dir: Path, namespace: str) -> Path | None:
    """Pick the best representative WOFF2 file for glyph extraction."""
    candidates = [
        font_dir / f"{namespace}-Regular.woff2",
        font_dir / f"{namespace}.woff2",
        font_dir / "var" / f"{namespace}[wght].woff2",
        font_dir / "var" / f"{namespace}[wdth,wght].woff2",
    ]
    for c in candidates:
        if c.is_file():
            return c

    root_woff2 = sorted(font_dir.glob("*.woff2"))
    if root_woff2:
        return root_woff2[0]

    var_woff2 = sorted((font_dir / "var").glob("*.woff2")) if (font_dir / "var").is_dir() else []
    if var_woff2:
        return var_woff2[0]

    return None


def list_woff2_files(font_dir: Path) -> list[str]:
    """List all .woff2 files relative to font_dir, root files first then var/."""
    files: list[str] = []
    for p in sorted(font_dir.glob("*.woff2")):
        files.append(p.name)
    var_dir = font_dir / "var"
    if var_dir.is_dir():
        for p in sorted(var_dir.glob("*.woff2")):
            files.append(f"var/{p.name}")
    return files


@contextmanager
def resolve_fonts_dir(
    repo_path: Path | None,
    force_remote: bool,
    repo_url: str,
    ref: str | None,
) -> Iterator[Path]:
    """Yield the path to the `fonts/` directory from a local repo or a temporary GitHub clone."""
    if not force_remote:
        candidate = repo_path or (
            Path(os.environ["TWF_REPO"]) if os.environ.get("TWF_REPO") else DEFAULT_LOCAL_REPO
        )
        fonts_dir = candidate / "fonts"
        if fonts_dir.is_dir():
            print(f"Using local Thai Web Fonts repo: {candidate}")
            yield fonts_dir
            return
        if repo_path is not None or os.environ.get("TWF_REPO"):
            raise SystemExit(f"Thai Web Fonts fonts directory not found at {fonts_dir}")

    with tempfile.TemporaryDirectory(prefix="thai-web-fonts-") as tmp_dir:
        clone_dir = Path(tmp_dir) / "thai-web-fonts"
        cmd = ["git", "clone", "--depth", "1"]
        if ref:
            cmd.extend(["--branch", ref])
        cmd.extend([repo_url, str(clone_dir)])
        print(f"Cloning {repo_url} ({ref or 'default branch'}) into temporary directory...")
        try:
            subprocess.run(cmd, check=True)
        except FileNotFoundError as exc:
            raise SystemExit("git is required to clone from GitHub when no local repo is available.") from exc
        except subprocess.CalledProcessError as exc:
            raise SystemExit(f"Failed to clone {repo_url} (exit code {exc.returncode}).") from exc

        fonts_dir = clone_dir / "fonts"
        if not fonts_dir.is_dir():
            raise SystemExit(f"Cloned repository does not contain a fonts/ directory: {fonts_dir}")
        yield fonts_dir


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Sync font file lists and glyph codepoints for Thai Web Fonts."
    )
    parser.add_argument(
        "--repo",
        type=Path,
        default=None,
        help=f"Path to local thai-web-fonts repo (default: $TWF_REPO or {DEFAULT_LOCAL_REPO})",
    )
    parser.add_argument(
        "--remote",
        action="store_true",
        help="Clone from GitHub into a temporary directory even if a local repo exists",
    )
    parser.add_argument(
        "--repo-url",
        default=DEFAULT_REPO_URL,
        help=f"GitHub repository URL to clone (default: {DEFAULT_REPO_URL})",
    )
    parser.add_argument(
        "--ref",
        default=None,
        help="Git branch or tag to clone when fetching from GitHub (default: repository default branch)",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    META_OUT.parent.mkdir(parents=True, exist_ok=True)
    GLYPHS_OUT_DIR.mkdir(parents=True, exist_ok=True)

    fonts_meta: dict[str, dict[str, list[str]]] = {}
    count = 0

    with resolve_fonts_dir(args.repo, args.remote, args.repo_url, args.ref) as twf_fonts_dir:
        for font_dir in sorted(twf_fonts_dir.iterdir()):
            if not font_dir.is_dir():
                continue
            namespace = font_dir.name
            woff2_files = list_woff2_files(font_dir)
            fonts_meta[namespace] = {"files": woff2_files}

            primary = pick_primary_woff2(font_dir, namespace)
            if primary is None:
                print(f"[WARN] No .woff2 found for {namespace}")
                continue

            codepoints = extract_codepoints(primary)
            glyph_file = GLYPHS_OUT_DIR / f"{namespace}.json"
            glyph_file.write_text(
                json.dumps(
                    {
                        "namespace": namespace,
                        "total": len(codepoints),
                        "codepoints": codepoints,
                    },
                    separators=(",", ":"),
                ),
                encoding="utf-8",
            )
            count += 1
            print(f"  {namespace}: {len(woff2_files)} woff2, {len(codepoints)} glyphs")

    # External font: MiSansThai (+ MiSansLatinVF pair)
    print(f"Fetching MiSansThai from {MISANS_VF_URL} ...")
    req = urllib.request.Request(MISANS_VF_URL, headers={"User-Agent": "thai-web-fonts-sync/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        misans_bytes = io.BytesIO(resp.read())
    misans_thai_cps = extract_codepoints(misans_bytes)

    print(f"Fetching MiSansLatin from {MISANS_LATIN_VF_URL} ...")
    req_latin = urllib.request.Request(
        MISANS_LATIN_VF_URL, headers={"User-Agent": "thai-web-fonts-sync/1.0"}
    )
    with urllib.request.urlopen(req_latin, timeout=30) as resp:
        misans_latin_bytes = io.BytesIO(resp.read())
    misans_latin_cps = extract_codepoints(misans_latin_bytes)

    misans_cps = sorted(set(misans_thai_cps) | set(misans_latin_cps))
    (GLYPHS_OUT_DIR / "MiSansThai.json").write_text(
        json.dumps(
            {
                "namespace": "MiSansThai",
                "total": len(misans_cps),
                "codepoints": misans_cps,
            },
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    fonts_meta["MiSansThai"] = {"files": []}
    count += 1
    print(
        f"  MiSansThai (external): {len(misans_thai_cps)} Thai + {len(misans_latin_cps)} Latin = {len(misans_cps)} unique glyphs"
    )

    meta_payload = {
        "twfVersion": TWF_VERSION,
        "twfVersionMinor": TWF_VERSION_MINOR,
        "twfVersionMajor": TWF_VERSION_MAJOR,
        "fonts": dict(sorted(fonts_meta.items())),
    }
    META_OUT.write_text(
        json.dumps(meta_payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"\nDone! Generated metadata and glyphs for {count} fonts.")


if __name__ == "__main__":
    main()
