#!/usr/bin/env python3
"""Zip a built bundle into the release asset (smtm-toolbox.zip), reproducibly.

    python3 tools/pack_bundle.py <bundle-dir> <out.zip> <version>

Python's zipfile sets the UTF-8 name flag for non-ASCII names (macOS `zip` does
not, so Chinese file names show as mojibake in some tools). Paths are sorted and
every entry gets one fixed timestamp and mode, so the same bundle always yields
the same bytes and SHA256. After writing, the archive is reopened and checked:
exactly one SKILL.md, the version string in it, and the UTF-8 flag on every
non-ASCII name. Any failure exits non-zero.
"""
import hashlib
import sys
import zipfile
from pathlib import Path

FIXED = (2026, 1, 1, 0, 0, 0)


def main() -> int:
    if len(sys.argv) != 4:
        print(__doc__)
        return 2
    src, out, version = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
    files = sorted(p for p in src.rglob("*") if p.is_file() and not p.name.startswith("."))
    out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in files:
            info = zipfile.ZipInfo(p.relative_to(src).as_posix(), date_time=FIXED)
            info.external_attr = 0o644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, p.read_bytes())
    with zipfile.ZipFile(out) as z:
        names = z.namelist()
        skills = [n for n in names if n.split("/")[-1] == "SKILL.md"]
        assert skills == ["SKILL.md"], f"expected one top-level SKILL.md, got {skills}"
        assert f"（版本 {version}）" in z.read("SKILL.md").decode(), "version missing from SKILL.md"
        for i in z.infolist():
            if not i.filename.isascii():
                assert i.flag_bits & 0x800, f"UTF-8 flag missing: {i.filename}"
    sha = hashlib.sha256(out.read_bytes()).hexdigest()
    print(f"{out}  {len(names)} files  {out.stat().st_size} bytes  sha256 {sha[:20]}…")
    return 0


if __name__ == "__main__":
    sys.exit(main())
