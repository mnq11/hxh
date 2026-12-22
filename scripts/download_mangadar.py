#!/usr/bin/env python3
"""Download the user's authorized Mangadar chapter images into local folders.

Uses the ordinary image URLs embedded in each public chapter page, sends that
page as the image referrer, keeps cookies from the same session, and limits the
request rate. A 403 stops the run; the script does not work around access
denials. No third-party Python packages are required.
"""
from __future__ import annotations

import argparse
import base64
import mimetypes
import re
import subprocess
import sys
import time
from http.cookiejar import CookieJar
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPCookieProcessor, Request, build_opener


PROJECT = Path(__file__).resolve().parents[1]
BASE_URL = "https://mangadar.com/manga/hunter-x-hunter/{chapter}/"
DEFAULT_ROOT = PROJECT / "assets" / "manga" / "hunter-x-hunter"
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "Chrome/131.0.0.0 Safari/537.36"
)
MAX_PAGE_BYTES = 12 * 1024 * 1024
MAX_IMAGE_BYTES = 50 * 1024 * 1024


class ReaderParser:
    """Extract image metadata from the reader's image elements."""

    def __init__(self) -> None:
        from html.parser import HTMLParser

        class Parser(HTMLParser):
            def __init__(self, outer: "ReaderParser") -> None:
                super().__init__()
                self.outer = outer

            def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
                values = dict(attrs)
                if tag == "img" and values.get("data-mds"):
                    self.outer.images.append(values)

        self.images: list[dict[str, str | None]] = []
        self.parser = Parser(self)

    def feed(self, html: str) -> None:
        self.parser.feed(html)


class AccessBlocked(RuntimeError):
    pass


class RateLimited(RuntimeError):
    pass


class MangadarClient:
    def __init__(self, delay: float) -> None:
        self.opener = build_opener(HTTPCookieProcessor(CookieJar()))
        self.delay = delay
        self.last_request = 0.0

    def _pace(self) -> None:
        remaining = self.delay - (time.monotonic() - self.last_request)
        if remaining > 0:
            time.sleep(remaining)
        self.last_request = time.monotonic()

    def get(self, url: str, *, referer: str | None = None, is_image: bool = False) -> tuple[bytes, str]:
        headers = {
            "User-Agent": USER_AGENT,
            "Accept": (
                "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"
                if is_image else
                "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
            ),
        }
        if referer:
            headers["Referer"] = referer
        request = Request(url, headers=headers)
        for attempt in range(3):
            self._pace()
            try:
                with self.opener.open(request, timeout=45) as response:
                    limit = MAX_IMAGE_BYTES if is_image else MAX_PAGE_BYTES
                    body = response.read(limit + 1)
                    if len(body) > limit:
                        raise RuntimeError(f"Response exceeds {limit // (1024 * 1024)} MiB")
                    return body, response.headers.get("Content-Type", "").split(";", 1)[0].lower()
            except HTTPError as error:
                if error.code == 403:
                    raise AccessBlocked(f"HTTP 403 for {urlsplit(url).path}") from error
                if error.code == 429:
                    retry_after = error.headers.get("Retry-After", "")
                    try:
                        wait = max(float(retry_after), 1.0)
                    except ValueError:
                        wait = 4.0 * (attempt + 1)
                    if attempt < 2:
                        time.sleep(wait)
                        continue
                    raise RateLimited("Mangadar returned HTTP 429 repeatedly") from error
                if error.code in {500, 502, 503, 504} and attempt < 2:
                    time.sleep(2.0 * (attempt + 1))
                    continue
                raise
            except (TimeoutError, URLError, OSError):
                if attempt == 2:
                    raise
                time.sleep(2.0 * (attempt + 1))
        raise RuntimeError("Request retries exhausted")


def image_url(token: str, page_url: str) -> str:
    token = token.strip()
    if token.startswith(("https://", "http://", "//", "/")):
        decoded = token
    else:
        padding = "=" * ((4 - len(token) % 4) % 4)
        try:
            decoded = base64.urlsafe_b64decode(token + padding).decode("utf-8").strip()
        except (ValueError, UnicodeDecodeError) as error:
            raise ValueError("Reader image URL is not valid base64") from error
    url = urljoin(page_url, decoded)
    parsed = urlsplit(url)
    host = (parsed.hostname or "").lower()
    if parsed.scheme != "https" or not (host == "mangadar.com" or host.endswith(".mangadar.com")):
        raise ValueError("Reader page supplied an unexpected image host")
    return url


def page_number(attrs: dict[str, str | None], fallback: int) -> int:
    match = re.search(r"\d+", attrs.get("data-page") or "")
    return int(match.group()) if match else fallback


def image_extension(content_type: str, data: bytes) -> str:
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    if len(data) > 12 and data[4:8] == b"ftyp" and data[8:12] in {b"avif", b"avis"}:
        return ".avif"
    extension = mimetypes.guess_extension(content_type)
    if content_type.startswith("image/") and extension in {".jpg", ".jpe", ".jpeg", ".png", ".webp", ".gif", ".avif"}:
        return ".jpg" if extension in {".jpe", ".jpeg"} else extension
    raise ValueError(f"Not a supported raster image ({content_type or 'unknown content type'})")


def chapter_folder(number: int) -> str:
    return f"chapter-{number:03d}"


def save_atomic(target: Path, data: bytes) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_suffix(target.suffix + ".part")
    with temp.open("wb") as stream:
        stream.write(data)
    temp.replace(target)


def download_chapter(client: MangadarClient, number: int, root: Path) -> tuple[int, int, int]:
    page_url = BASE_URL.format(chapter=number)
    html_bytes, content_type = client.get(page_url)
    if "html" not in content_type:
        raise ValueError(f"Chapter {number} returned {content_type or 'an unknown type'}")
    parser = ReaderParser()
    parser.feed(html_bytes.decode("utf-8", "replace"))
    if not parser.images:
        raise ValueError(f"Chapter {number} has no reader image URLs")
    images = sorted(enumerate(parser.images, start=1), key=lambda item: (page_number(item[1], item[0]), item[0]))
    destination = root / chapter_folder(number)
    downloaded = skipped = 0
    for fallback, attrs in images:
        page = page_number(attrs, fallback)
        pattern = f"page-{page:04d}.*"
        if any(path.is_file() and path.suffix.lower() != ".part" for path in destination.glob(pattern)):
            skipped += 1
            continue
        token = attrs.get("data-mds") or ""
        image = image_url(token, page_url)
        payload, image_type = client.get(image, referer=page_url, is_image=True)
        extension = image_extension(image_type, payload)
        save_atomic(destination / f"page-{page:04d}{extension}", payload)
        downloaded += 1
    return len(images), downloaded, skipped


def main() -> int:
    parser = argparse.ArgumentParser(description="Download authorized Hunter × Hunter chapter pages from Mangadar.")
    parser.add_argument("--start", type=int, default=0, help="first chapter number (default: 0)")
    parser.add_argument("--end", type=int, default=420, help="last chapter number (default: 420)")
    parser.add_argument("--delay", type=float, default=0.35, help="minimum seconds between requests (minimum: 0.2)")
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT, help="local folder for numbered chapter directories")
    args = parser.parse_args()
    if args.start < 0 or args.end > 420 or args.start > args.end:
        parser.error("chapter range must satisfy 0 <= --start <= --end <= 420")
    if args.delay < 0.2:
        parser.error("--delay must be at least 0.2 seconds to avoid a high request rate")

    client = MangadarClient(args.delay)
    root = args.root.resolve()
    failures: list[str] = []
    total_pages = total_downloaded = total_skipped = 0
    blocked = False
    for number in range(args.start, args.end + 1):
        try:
            pages, downloaded, skipped = download_chapter(client, number, root)
            total_pages += pages
            total_downloaded += downloaded
            total_skipped += skipped
            if (number - args.start) % 5 == 0 or number == args.end:
                print(f"Chapter {number}: {pages} pages, {downloaded} downloaded, {skipped} already local", flush=True)
        except AccessBlocked as error:
            failures.append(f"Chapter {number}: {error}")
            print(f"Access denied; stopping without retrying around it: {error}", flush=True)
            blocked = True
            break
        except RateLimited as error:
            failures.append(f"Chapter {number}: {error}")
            print(f"Rate limit reached; stopping: {error}", flush=True)
            blocked = True
            break
        except Exception as error:
            failures.append(f"Chapter {number}: {type(error).__name__}: {error}")
            print(f"Chapter {number} failed: {type(error).__name__}: {error}", flush=True)

    print(f"Download run finished: {total_downloaded} pages saved, {total_skipped} already local, {len(failures)} chapter errors.", flush=True)
    print("Updating the local chapter index...", flush=True)
    indexer = PROJECT / "scripts" / "index_manga.py"
    result = subprocess.run([sys.executable, str(indexer)], cwd=PROJECT, check=False)
    if result.returncode:
        failures.append("Local index generation failed")
    if failures:
        print("Some chapters need another run; existing files were kept.", flush=True)
        for failure in failures[:20]:
            print(" - " + failure, flush=True)
        if len(failures) > 20:
            print(f" - ... and {len(failures) - 20} more", flush=True)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
