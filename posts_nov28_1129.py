#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""NOV 28: SIDE QUEST (11/29, his "upload everything on the website except for the Thanksgiving shit. so the carousel, the two
videos"): the night's 18-slide Instagram carousel as its own page, 0fftheprint.com/sidequest/, swiping as the one seamless strip it
was made as. NOV 28 has no night page (only the carousel and two cuts went up), so this is a stand-alone drop: its own back key
home, a row in content/drops.json (the timeline's "new drop" card), and a line pointing at the two cuts on THE TAPE
(content/video.json, from "NOV 28 · The Gallery → Paper Tiger → Rumble").
Pictures are the posted files (the shoot's OUT/LAYOUT/CAROUSEL/SIDE QUEST/POST, on Drive), re-saved as 1080 px webp; no title in
VP Deadeye (his 11/14 rule: never on photo content). Idempotent: run it again and nothing doubles.
Usage: SRC=<folder with sidequest_01..18.jpg + STRIP.jpg> /usr/bin/python3 posts_nov28_1129.py"""
import html, json, os
from PIL import Image
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get('SRC', '/Users/vmp/Google Drive/My Drive/04_PRODUCTION/Shoots/2026-11-28_NOV-28/OUT/LAYOUT/CAROUSEL/SIDE QUEST')
SLIDES = [os.path.join(SRC, f'sidequest_{i:02d}.jpg') if os.path.exists(os.path.join(SRC, f'sidequest_{i:02d}.jpg'))
          else os.path.join(SRC, 'POST', f'sidequest_{i:02d}.jpg') for i in range(1, 19)]
STRIP = os.path.join(SRC, 'STRIP.jpg')
OUT = os.path.join(ROOT, 'sidequest'); os.makedirs(OUT, exist_ok=True)

def webp(src, name):
    im = Image.open(src).convert('RGB'); assert im.size == (1440, 1920), (src, im.size)
    im.resize((1080, 1440), Image.LANCZOS).save(os.path.join(OUT, name), 'WEBP', quality=80, method=6)
    return name

slides = [webp(f, f'sq-{i:02d}.webp') for i, f in enumerate(SLIDES, 1)]

# the timeline card (16:9) and the share card: the start of the strip, the title screen
strip = Image.open(STRIP).convert('RGB'); assert strip.size == (25920, 1920), strip.size
strip.crop((0, 0, 3413, 1920)).resize((1280, 720), Image.LANCZOS).save(os.path.join(OUT, 'card.jpg'), 'JPEG', quality=84, optimize=True, progressive=True)
strip.crop((0, 0, 3657, 1920)).resize((1200, 630), Image.LANCZOS).save(os.path.join(OUT, 'preview.jpg'), 'JPEG', quality=86, optimize=True, progressive=True)

E_ = html.escape
def img(name, alt, eager=False):
    lazy = '' if eager else ' loading="lazy"'       # outside the f-string: /usr/bin/python3 is 3.9
    return (f'<a href="{name}" target="_blank" rel="noopener"><img src="{name}" alt="{E_(alt)}" width="1080" height="1440"'
            f'{lazy} decoding="async"></a>')

row_html = '\n'.join(f'      {img(n, f"Side Quest, slide {i} of 18", eager=i <= 2)}' for i, n in enumerate(slides, 1))
DESC = 'NOV 28, the whole run as one strip: The Gallery, Paper Tiger, then Rumble. 18 slides.'
page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>SIDE QUEST · NOV 28 · 0FF THE PRINT</title>
<meta name="description" content="{E_(DESC)}">
<link rel="canonical" href="https://0fftheprint.com/sidequest/">
<meta name="theme-color" content="#0a0a0d">
<meta property="og:type" content="website">
<meta property="og:site_name" content="0FF THE PRINT">
<meta property="og:title" content="SIDE QUEST · NOV 28">
<meta property="og:description" content="{E_(DESC)}">
<meta property="og:url" content="https://0fftheprint.com/sidequest/">
<meta property="og:image" content="https://0fftheprint.com/sidequest/preview.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The start of the Side Quest strip: the night's title screen.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="../assets/favicon.svg">
<link rel="apple-touch-icon" href="../assets/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@900&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<!-- Built by posts_nov28_1129.py (repo root) from the posted carousel files. Self-contained: no shared CSS/JS. -->
<style>
:root{{--bg:#0a0a0d;--line:#23222b;--ink:#f4eef2;--muted:#9a93a3;--glow:#7ef0c1;--blood:#c2121c;
--f-display:'Saira Condensed',sans-serif;--f-body:'Inter',system-ui,sans-serif;--f-mono:'JetBrains Mono',monospace}}
*{{box-sizing:border-box}}
html{{background:var(--bg);-webkit-text-size-adjust:100%;text-size-adjust:100%}}
body{{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 var(--f-body);-webkit-font-smoothing:antialiased}}
a{{color:inherit}}
.key{{position:fixed;left:max(12px,env(safe-area-inset-left,0px));top:max(6px,env(safe-area-inset-top,0px));z-index:50;display:inline-flex;align-items:center;gap:6px;
  min-width:82px;min-height:44px;padding:0 14px;border-radius:999px;background:linear-gradient(#3d3b45,#25232b);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 4px 0 #08070b,0 6px 12px rgba(0,0,0,.5);color:#f1eef6;font:700 12px/1 system-ui,sans-serif;
  letter-spacing:.08em;text-transform:uppercase;text-decoration:none}}
.key span{{font-size:18px;line-height:1}}
.key:focus-visible,a:focus-visible,.row:focus-visible{{outline:2px solid #fff;outline-offset:3px}}
.wrap{{max-width:1180px;margin:0 auto;padding:calc(70px + env(safe-area-inset-top,0px)) 16px 40px}}
.kick{{font-family:var(--f-mono);font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--glow);margin:0}}
h1{{font-family:var(--f-display);font-weight:900;font-size:clamp(52px,14vw,120px);line-height:.88;letter-spacing:-.01em;margin:6px 0 10px;text-transform:uppercase}}
.lede{{max-width:640px;color:var(--muted);margin:0}}
.note{{font-family:var(--f-mono);font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin:26px 0 14px}}
.note a{{color:var(--glow);text-decoration:none}}
.row{{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:var(--glow) transparent;
  margin:0 -16px;padding:0 16px 10px;gap:0;scroll-padding-inline:16px}}
.row img{{display:block;width:min(84vw,460px);height:auto;aspect-ratio:3/4;background:#16141a}}
.row a{{flex:none;scroll-snap-align:none;margin:0}}
.row a:first-child{{scroll-snap-align:start}}
.foot{{margin-top:48px;padding-top:20px;border-top:1px solid var(--line);font-family:var(--f-mono);font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}}
.foot a{{color:var(--glow);text-decoration:none}}
@media (prefers-reduced-motion:reduce){{.row{{scroll-behavior:auto}}}}
</style>
</head>
<body>
<a class="key" href="../" aria-label="Back to 0FF THE PRINT"><span aria-hidden="true">&lsaquo;</span>Home</a>
<main class="wrap">
  <p class="kick">The Gallery &rarr; Paper Tiger &rarr; Rumble &nbsp;·&nbsp; Nov 28, 2026</p>
  <h1>Side Quest</h1>
  <p class="lede">The whole run in one swipe: one strip, eighteen slides. Tap any slide to open it full size.</p>

  <p class="note">18 slides, one strip &nbsp;·&nbsp; swipe it &nbsp;·&nbsp; the cuts play on <a href="../video/">the tape</a></p>
  <div class="row" role="region" aria-label="Side Quest, 18 slides" tabindex="0">
{row_html}
  </div>

  <div class="foot"><a href="../video/">Side Quest and The Pit on the tape &rarr;</a><br><br>
    Shot by 0FF THE PRINT &nbsp;·&nbsp; <a href="https://instagram.com/vamppsych">@vamppsych</a></div>
</main>
</body>
</html>
'''
assert '–' not in page and '—' not in page, 'no en or em dashes on the site'
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(page)

# the timeline: a "new drop" card (cathedral.js drops())
dp = os.path.join(ROOT, 'content', 'drops.json'); d = json.load(open(dp, encoding='utf-8'))
row = {"up": "2026-11-29", "title": "SIDE QUEST: NOV 28",
       "line": "The whole run as one strip: The Gallery, Paper Tiger, then Rumble. Eighteen slides, one swipe.",
       "link": "sidequest/", "thumb": "sidequest/card.jpg", "go": "swipe the run"}
d['items'] = [row] + [it for it in d['items'] if it.get('link') != row['link']]
open(dp, 'w', encoding='utf-8').write(json.dumps(d, indent=2, ensure_ascii=False) + '\n')
size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(f'sidequest page: {len(slides)} slides, {size // 1024} KB in {os.path.relpath(OUT, ROOT)}; drops.json {len(d["items"])} rows')
