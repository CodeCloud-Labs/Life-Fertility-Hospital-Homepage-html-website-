#!/usr/bin/env python3
"""
Download every external photo used by the website, convert it to WebP and keep it inside the site.

Run it once, on a computer with internet:
    pip install pillow
    python tools/localize-images.py

What it does
  1. Finds image links to images.unsplash.com, assets.zyrosite.com, drdeeptiguptalko.in and i.ytimg.com
     in every .html, .css and .js file of the site.
  2. Downloads each one, saves it as WebP in images/ext/.
  3. Rewrites the links so the site no longer depends on those websites.
Links that cannot be downloaded are left unchanged and listed at the end, so you can run it again.
Use --dry-run to only list what would change. Use --root PATH to point at another copy of the site.
"""
import argparse, html, re, sys, io, time, urllib.request, urllib.parse
from pathlib import Path

HOSTS = r"(?:images\.unsplash\.com|assets\.zyrosite\.com|drdeeptiguptalko\.in|i\.ytimg\.com)"
URL = re.compile(r"https?://(?:images\.unsplash\.com|assets\.zyrosite\.com|i\.ytimg\.com)/[^\"'\s)<>]*|https?://drdeeptiguptalko\.in/[^\"'\s)<>]*\.(?:jpe?g|png|webp|gif|avif)")
SITE = "https://www.lifehospitallko.in"


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (site image localiser)", "Accept": "image/webp,image/jpeg,image/png,image/*"})
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.5 * (attempt + 1))
    raise last


def parse(url):
    """-> (group, requested width, requested height). One download per group, sizes are cut locally."""
    u = urllib.parse.urlparse(url)
    q = urllib.parse.parse_qs(u.query)
    path = u.path
    if u.netloc.startswith("images.unsplash.com"):
        w, h = q.get("w", [None])[0], q.get("h", [None])[0]
        return "unsplash-" + path.strip("/").replace("photo-", ""), int(w) if w else None, int(h) if h else None
    if u.netloc.startswith("assets.zyrosite.com"):
        w = re.search(r"w=(\d+)", path)
        h = re.search(r"h=(\d+)", path)
        return "zyro-" + Path(path).stem.lower(), int(w.group(1)) if w else None, int(h.group(1)) if h else None
    if u.netloc.startswith("i.ytimg.com"):
        parts = [p for p in path.split("/") if p]
        return "yt-" + "-".join(Path(p).stem for p in parts[-2:]), None, None
    return "clinic-" + Path(path).stem.lower(), None, None


def source_url(group, sample, maxw):
    """Address of the largest, uncropped version of a photo."""
    u = urllib.parse.urlparse(sample)
    if group.startswith("unsplash-"):
        return f"https://images.unsplash.com{u.path}?auto=format&q=85&w={max(1600, min(maxw, 2400))}"
    if group.startswith("zyro-"):
        p = re.sub(r"w=\d+", "w=1920", u.path)
        p = re.sub(r",?h=\d+", "", p)
        p = p.replace("fit=crop", "fit=scale-down")
        return f"https://assets.zyrosite.com{p}"
    return sample


def cut(im, w, h):
    from PIL import Image
    im = im.convert("RGB")
    if w and h:
        target = w / h
        iw, ih = im.size
        if iw / ih > target:
            nw = int(ih * target)
            im = im.crop(((iw - nw) // 2, 0, (iw - nw) // 2 + nw, ih))
        else:
            nh = int(iw / target)
            im = im.crop((0, (ih - nh) // 2, iw, (ih - nh) // 2 + nh))
        return im.resize((w, h), Image.LANCZOS)
    if w and im.width > w:
        return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.thumbnail((1920, 1920))
    return im


def save(im, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=78, method=6)
    return dest.stat().st_size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=str(Path(__file__).resolve().parent.parent))
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    root = Path(a.root)
    files = [p for ext in ("*.html", "css/*.css", "js/*.js") for p in root.glob(ext)]
    found = {}
    for f in files:
        for raw in URL.findall(f.read_text(encoding="utf-8", errors="ignore")):
            found.setdefault(raw, set()).add(f)
    print(f"{len(found)} external image links in {len(files)} files")
    if a.dry_run:
        for raw in sorted(found):
            print("  ", html.unescape(raw)[:110])
        return 0
    from PIL import Image
    groups = {}
    for raw in sorted(found):
        url = html.unescape(raw)
        g, w, h = parse(url)
        groups.setdefault(g, []).append((raw, url, w, h))
    done, failed, total = {}, [], 0
    for g, items in sorted(groups.items()):
        maxw = max([w or 0 for _, _, w, _ in items] + [0])
        src = source_url(g, items[0][1], maxw)
        try:
            img = Image.open(io.BytesIO(fetch(src)))
            img.load()
        except Exception as e:  # noqa: BLE001
            for _, url, _, _ in items:
                failed.append((url, str(e)))
            print("FAIL", g, "-", e)
            continue
        for raw, url, w, h in items:
            name = g + (f"-{w}x{h}" if w and h else f"-{w}" if w else "")
            dest = root / "images" / "ext" / f"{name}.webp"
            if not dest.exists():
                total += save(cut(img, w, h), dest)
            done[raw] = name
        print("ok  ", g, f"({len(items)} sizes)")
    for f in files:
        text = f.read_text(encoding="utf-8", errors="ignore")
        new = text
        prefix = "../images/ext/" if f.parent.name == "css" else "images/ext/"
        for raw, name in done.items():
            new = re.sub(r'(?<=content=")' + re.escape(raw), f"{SITE}/images/ext/{name}.webp", new)  # og:image needs a full link
            new = new.replace(raw, prefix + name + ".webp")
        new = re.sub(r'<link rel="preconnect" href="https://(?:images\.unsplash\.com|assets\.zyrosite\.com|drdeeptiguptalko\.in|i\.ytimg\.com)"[^>]*>\n?', "", new)
        if new != text:
            f.write_text(new, encoding="utf-8")
    print(f"\nDone: {len(done)} images saved ({total // 1024} KB new), {len(failed)} failed.")
    for u, e in failed:
        print("  could not download:", u)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
