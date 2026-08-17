"""Regenerate docs/Code-File-Inventory.xlsx from the current codebase."""

from __future__ import annotations

import re
from datetime import date
from pathlib import Path

import openpyxl
from openpyxl.styles import Font

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "Code-File-Inventory.xlsx"
EXTS = {".ts", ".tsx", ".js", ".jsx"}
SKIP_DIRS = {
    "node_modules",
    "android",
    "ios",
    ".git",
    ".expo",
    "dist",
    "build",
    "coverage",
    ".cursor",
}

old_purpose: dict[str, str] = {}
if OUT.exists():
    wb_old = openpyxl.load_workbook(OUT)
    ws_old = wb_old["Code files"]
    for row in ws_old.iter_rows(min_row=2, max_row=ws_old.max_row, values_only=True):
        path, purpose = row[1], row[3]
        if path and purpose and "GRAND TOTAL" not in str(path):
            old_purpose[str(path).replace("\\", "/")] = str(purpose)


def should_skip(path: Path) -> bool:
    if set(path.parts) & SKIP_DIRS:
        return True
    return path.name == "package-lock.json"


def count_lines(path: Path) -> int:
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return 0
    if not text:
        return 0
    return text.count("\n") + (0 if text.endswith("\n") else 1)


def header_purpose(path: Path) -> str | None:
    try:
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()[:40]
    except OSError:
        return None
    buf: list[str] = []
    in_block = False
    for line in lines:
        s = line.strip()
        if not in_block:
            if s.startswith("/**"):
                in_block = True
                rest = s[3:].strip().lstrip("*").strip()
                if rest and not rest.startswith("/"):
                    buf.append(rest)
                if "*/" in s[3:]:
                    break
                continue
            if s.startswith("//") and not s.startswith("// @"):
                t = s[2:].strip()
                return t[:160] if t else None
            if s.startswith(("import ", "export ", "'", '"')):
                break
            continue
        if "*/" in s:
            rest = s.split("*/", 1)[0].lstrip("*").strip()
            if rest:
                buf.append(rest)
            break
        if s.startswith("*"):
            rest = s[1:].strip()
            if rest and not rest.startswith("@"):
                buf.append(rest)
            continue
        break
    if not buf:
        return None
    text = re.sub(r"\s+", " ", " ".join(buf)).strip()
    return text[:180] if len(text) >= 8 else None


def heuristic_purpose(rel: str) -> str:
    p = rel.replace("\\", "/")
    name = Path(p).stem
    if "/__tests__/" in p or p.endswith((".test.ts", ".test.tsx")):
        base = re.sub(r"\.(test|spec)$", "", name)
        parent = (
            Path(p).parent.parent.name if "/__tests__/" in p else Path(p).parent.name
        )
        return f"Unit tests for {parent}/{base}"
    if p.startswith("app/"):
        if p.endswith("_layout.tsx"):
            return "Expo Router layout / navigator for this segment"
        return f"App route screen: {p[4:]}"
    if p.startswith("domain/"):
        return f"Domain logic: {p[len('domain/') :]}"
    if p.startswith("application/"):
        return f"Application orchestration: {p[len('application/') :]}"
    if p.startswith("storage/"):
        return f"Local persistence / storage: {p[len('storage/') :]}"
    if p.startswith("ui/"):
        return f"UI: {p[len('ui/') :]}"
    if p.startswith("importExport/"):
        return f"Import/export: {p[len('importExport/') :]}"
    if p.startswith("capture/"):
        return f"Device capture (SMS/platform): {p[len('capture/') :]}"
    if p.startswith("features/"):
        return f"Optional feature: {p[len('features/') :]}"
    if p.startswith("scripts/"):
        return f"Repo script: {name}"
    if p.startswith("plugins/"):
        return f"Expo config plugin: {name}"
    if p.startswith(".scratch/"):
        return "Scratch/prototype helper (non-production)"
    if p.endswith("babel.config.js"):
        return "Babel config for Expo / Metro"
    if p.endswith("metro.config.js"):
        return "Metro bundler config"
    if p.endswith("jest.setup.js"):
        return "Jest test environment setup"
    if p.endswith("tailwind.config.js"):
        return "Tailwind / NativeWind config"
    if p.endswith(".d.ts"):
        return f"TypeScript ambient declarations: {name}"
    return f"Source: {p}"


def purpose_for(rel: str, path: Path) -> str:
    if rel in old_purpose:
        prev = old_purpose[rel]
        if prev.startswith(
            (
                "UI:",
                "Domain logic:",
                "Domain:",
                "Application:",
                "Storage:",
                "Source:",
                "Unit tests for domain/",
            )
        ):
            hdr = header_purpose(path)
            if hdr:
                return hdr
        return prev
    return header_purpose(path) or heuristic_purpose(rel)


files: list[tuple[str, int, str]] = []
for path in sorted(ROOT.rglob("*")):
    if not path.is_file() or path.suffix not in EXTS or should_skip(path):
        continue
    rel = path.relative_to(ROOT).as_posix()
    files.append((rel, count_lines(path), purpose_for(rel, path)))

files.sort(key=lambda x: x[0].lower())
total_lines = sum(n for _, n, _ in files)

wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Code files"
ws.append(["#", "File", "Lines", "Purpose / Remarks"])
for cell in ws[1]:
    cell.font = Font(bold=True)

for i, (rel, lines, purpose) in enumerate(files, start=1):
    ws.append([i, rel, lines, purpose])

ws.append(
    [
        None,
        f"GRAND TOTAL — {len(files)} code files",
        total_lines,
        "All .ts/.tsx/.js/.jsx source excluding node_modules, android/, ios/, package-lock.json",
    ]
)
last = ws.max_row
for col in range(1, 5):
    ws.cell(last, col).font = Font(bold=True)

ws.column_dimensions["A"].width = 6
ws.column_dimensions["B"].width = 64
ws.column_dimensions["C"].width = 10
ws.column_dimensions["D"].width = 72
ws.auto_filter.ref = f"A1:D{last - 1}"
ws.freeze_panes = "A2"

summary = wb.create_sheet("Summary")
summary.append(["Metric", "Value"])
summary["A1"].font = Font(bold=True)
summary["B1"].font = Font(bold=True)
summary.append(["Total code files (rows)", len(files)])
summary.append(["Total lines of code", total_lines])
summary.append(
    ["Scope", ".ts, .tsx, .js, .jsx — excludes node_modules, android, ios, lockfile"]
)
summary.append(["Inventory date", date.today().isoformat()])
summary.column_dimensions["A"].width = 28
summary.column_dimensions["B"].width = 72

wb.save(OUT)
old_set = set(old_purpose)
new_set = {r for r, _, _ in files}
print(f"Wrote {OUT}")
print(f"Files: {len(files)}  Lines: {total_lines}")
print(f"Added: {len(new_set - old_set)}  Removed: {len(old_set - new_set)}")
for p in sorted(new_set - old_set):
    print(" +", p)
for p in sorted(old_set - new_set):
    print(" -", p)
