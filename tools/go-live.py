#!/usr/bin/env python3
"""Switch the whole site between preview (noindex) and live (indexable).

  python3 tools/go-live.py            # make live: remove noindex
  python3 tools/go-live.py --preview  # go back to noindex
  python3 tools/go-live.py --domain https://example.in   # also swap the domain in canonical/OG/sitemap

appointment-confirmation.html and 404.html always stay noindex.
"""
import re, sys, glob, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
preview = '--preview' in sys.argv
dom = sys.argv[sys.argv.index('--domain')+1].rstrip('/') if '--domain' in sys.argv else None
KEEP = {'404.html', 'appointment-confirmation.html'}
OLD = 'https://www.lifehospitallko.in'
changed = 0
for f in glob.glob(root+'/*.html')+[root+'/sitemap.xml', root+'/robots.txt', root+'/manifest.webmanifest']:
    if not os.path.exists(f): continue
    s = o = open(f, encoding='utf-8').read()
    if f.endswith('.html') and os.path.basename(f) not in KEEP:
        s = s.replace('<meta name="robots" content="index, follow">' if preview else '<meta name="robots" content="noindex, nofollow">',
                      '<meta name="robots" content="noindex, nofollow">' if preview else '<meta name="robots" content="index, follow">')
    if dom: s = s.replace(OLD, dom)
    if s != o:
        open(f, 'w', encoding='utf-8').write(s); changed += 1
print(('Preview mode (noindex)' if preview else 'LIVE mode (index, follow)'), '-', changed, 'files updated')
if not preview: print('Next: upload everything, then submit sitemap.xml in Google Search Console.')
