#!/usr/bin/env python3
"""Index locally obtained Hunter × Hunter chapter pages for the site reader.

This tool only reads local folders and optional local CBZ/ZIP archives. It does
not connect to a manga website or download page images.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from pathlib import Path, PurePosixPath


PROJECT = Path(__file__).resolve().parents[1]
DEFAULT_ROOT = PROJECT / "assets" / "manga" / "hunter-x-hunter"
DEFAULT_MANIFEST = PROJECT / "assets" / "manga" / "manifest.json"
ENTITY_FILE = PROJECT / "site" / "data" / "entities.json"
IMAGE_EXTS = {".avif", ".jpeg", ".jpg", ".png", ".webp"}


def natural_key(value: str) -> list[object]:
    return [int(part) if part.isdigit() else part.casefold()
            for part in re.split(r"(\d+)", value)]


def chapter_folder(chapter_id: str) -> str:
    match = re.fullmatch(r"Chapter\s+(\d+)", chapter_id)
    if match:
        return "chapter-" + match.group(1).zfill(3)
    slug = re.sub(r"[^a-z0-9]+", "-", chapter_id.casefold()).strip("-")
    return slug or "special-chapter"


def chapter_records() -> dict[str, str]:
    with ENTITY_FILE.open(encoding="utf-8") as stream:
        entities = json.load(stream)
    chapters = {
        entity["id"]: chapter_folder(entity["id"])
        for entity in entities.values()
        if entity.get("ty") == "chapter"
    }
    # Mangadar exposes this separate numbered chapter before Chapter 1.
    chapters.setdefault("Chapter 0", "chapter-000")
    return chapters


def image_files(folder: Path) -> list[Path]:
    if not folder.is_dir():
        return []
    return sorted(
        (path for path in folder.rglob("*")
         if path.is_file() and not path.is_symlink() and path.suffix.casefold() in IMAGE_EXTS),
        key=lambda path: natural_key(path.relative_to(folder).as_posix()),
    )


def extract_archives(archives: Path, root: Path, folders: dict[str, str]) -> None:
    if not archives.is_dir():
        print(f"Archive folder not found; skipping: {archives}")
        return
    folder_to_id = {folder: chapter_id for chapter_id, folder in folders.items()}
    for archive in sorted(archives.iterdir(), key=lambda path: natural_key(path.name)):
        if not archive.is_file() or archive.suffix.casefold() not in {".cbz", ".zip"}:
            continue
        chapter_id = folder_to_id.get(archive.stem.casefold())
        if chapter_id is None:
            print(f"Skipping archive with an unrecognized name: {archive.name}")
            continue
        destination = root / folders[chapter_id]
        if image_files(destination):
            print(f"Skipping {archive.name}; {destination.name} already has image pages.")
            continue
        try:
            with zipfile.ZipFile(archive) as zf:
                members = [entry for entry in zf.infolist()
                           if not entry.is_dir()
                           and PurePosixPath(entry.filename.replace("\\", "/")).suffix.casefold() in IMAGE_EXTS]
                members.sort(key=lambda entry: natural_key(entry.filename.replace("\\", "/")))
                if not members:
                    print(f"No supported page images in {archive.name}")
                    continue
                destination.mkdir(parents=True, exist_ok=True)
                for index, entry in enumerate(members, start=1):
                    suffix = PurePosixPath(entry.filename.replace("\\", "/")).suffix.casefold()
                    target = destination / f"page-{index:04d}{suffix}"
                    with zf.open(entry) as source, target.open("wb") as output:
                        while chunk := source.read(1024 * 1024):
                            output.write(chunk)
            print(f"Extracted {len(members)} pages: {archive.name} -> {destination.name}/")
        except (OSError, zipfile.BadZipFile, RuntimeError) as error:
            print(f"Could not read {archive.name}: {error}", file=sys.stderr)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Index local manga page folders and optional CBZ/ZIP archives."
    )
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT,
                        help="folder containing one folder per chapter")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST,
                        help="output manifest.json path")
    parser.add_argument("--archives", type=Path,
                        help="optional folder of local chapter-001.cbz or .zip files")
    parser.add_argument("--init-folders", action="store_true",
                        help="create a folder for every chapter before indexing")
    args = parser.parse_args()

    root = args.root.resolve()
    manifest = args.manifest.resolve()
    media_root = manifest.parent
    try:
        root.relative_to(media_root)
    except ValueError:
        parser.error("--root must be inside the folder containing --manifest")

    folders = chapter_records()
    if args.init_folders:
        for folder_name in folders.values():
            (root / folder_name).mkdir(parents=True, exist_ok=True)
        print(f"Prepared {len(folders)} chapter folders under {root}")
    if args.archives:
        extract_archives(args.archives.resolve(), root, folders)

    chapters: dict[str, dict[str, list[dict[str, str]]]] = {}
    page_count = 0
    for chapter_id, folder_name in folders.items():
        folder = root / folder_name
        pages = image_files(folder)
        if not pages:
            continue
        entries = []
        for path in pages:
            relative = path.relative_to(media_root).as_posix()
            entries.append({"src": relative, "name": path.name})
        chapters[chapter_id] = {"pages": entries}
        page_count += len(entries)

    manifest.parent.mkdir(parents=True, exist_ok=True)
    temp = manifest.with_suffix(manifest.suffix + ".tmp")
    with temp.open("w", encoding="utf-8", newline="\n") as stream:
        json.dump({"schemaVersion": 1, "chapters": chapters}, stream,
                  ensure_ascii=False, indent=2)
        stream.write("\n")
    temp.replace(manifest)
    print(f"Indexed {len(chapters)} chapters and {page_count} pages -> {manifest}")
    if not chapters:
        print(f"Add page images under {root / 'chapter-001'} (one chapter folder per chapter).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
