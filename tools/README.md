# Tools

## localize-images.py  (run once, on a computer with internet)
Many photos on the site are still loaded from other websites (Unsplash, the old clinic site, Zyro).
This tool downloads them, converts them to WebP, stores them in `images/ext/` and updates the links.

1. Install Python 3 from python.org, then run: `pip install pillow`
2. Open a terminal in the website folder and run: `python tools/localize-images.py`
3. Open `index.html` and check the photos. Upload the whole folder.

Add `--dry-run` to list the links first. If some downloads fail (for example no internet), run it again.
Replace stock photos with your own hospital photos whenever you have them.

## go-live.py
Switches search-engine indexing on or off. See the file header.

## go-live.py
`python3 tools/go-live.py` removes noindex from every page (404 and the confirmation page stay noindex).
`python3 tools/go-live.py --preview` puts it back. `--domain https://yourdomain.in` swaps the domain in canonical, OG and sitemap.
