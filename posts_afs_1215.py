#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ALAMO FILM SOCIETY: THE INCEPTION (2026-12-12, Alamo City Studios, San Antonio).
Stand-alone drop page at 0fftheprint.com/inception/:
  - 5:4 4K-mastered web recap film ("The Inception", hosted on 0tp-media-4)
  - Locked 8-slide Light-Table 35mm Filmstrip seamless carousel (1080x1440 WebP)
  - 17 Lane A Tungsten 2383 press stills contact roll (1080x1440 WebP + lightbox)
  - Timeline drop card in content/drops.json + poster/thumb in video/afs-1212/
No VP Deadeye on photo content. No en or em dashes. Idempotent.
"""
import glob
import html
import json
import os
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOOT = os.environ.get(
    "AFS_SHOOT",
    "/Users/vmp/Google Drive/My Drive/4_SHOOTS/1_RECENT (Nov 2026)/2026-12-12_Alamo-Film-Society-Launch",
)
CAROUSEL_DIR = os.path.join(SHOOT, "02_Lane_B_Vamppsych_Carousel_v11_LOCKED", "01_IG_Carousel_8Slides_1440x1920")
LANE_A_DIR = os.path.join(SHOOT, "01_Lane_A_Alamo_Film_Society", "02_IG_Ready_1440x1920")
VID_DIR = os.path.join(SHOOT, "06_Final_Videos_StoryFirst_v4d_CoolClear_4K")

OUT = os.path.join(ROOT, "inception")
VID_OUT = os.path.join(ROOT, "video", "afs-1212")
os.makedirs(OUT, exist_ok=True)
os.makedirs(VID_OUT, exist_ok=True)

VIDEO_URL = "https://carlo72400-pixel.github.io/0tp-media-4/video/2026-12-12-alamo-film-society/afs-the-inception.mp4"

def save_webp(src, dest, size=(1080, 1440), quality=82):
    im = Image.open(src).convert("RGB")
    im = im.resize(size, Image.LANCZOS)
    im.save(dest, "WEBP", quality=quality, method=6)

def save_jpg(im, dest, quality=85):
    im.convert("RGB").save(dest, "JPEG", quality=quality, optimize=True, progressive=True)

# 1. Carousel slides (8 slides, 1440x1920 -> 1080x1440 webp)
slide_files = sorted(glob.glob(os.path.join(CAROUSEL_DIR, "Slide_*.jpg")))
assert len(slide_files) == 8, f"Expected 8 carousel slides, found {len(slide_files)}"
slides = []
for i, sf in enumerate(slide_files, 1):
    name = f"afs-slide-{i:02d}.webp"
    save_webp(sf, os.path.join(OUT, name), (1080, 1440), quality=82)
    slides.append(name)

# 2. Lane A Tungsten 2383 press stills (17 stills, 1440x1920 -> 900x1200 webp + 480x640 thumb)
still_files = sorted(glob.glob(os.path.join(LANE_A_DIR, "*_IG3x4.jpg")))
assert len(still_files) == 17, f"Expected 17 Lane A stills, found {len(still_files)}"
stills = []
for i, sf in enumerate(still_files, 1):
    full_name = f"roll-{i:02d}.webp"
    thumb_name = f"roll-{i:02d}-t.webp"
    save_webp(sf, os.path.join(OUT, full_name), (960, 1280), quality=82)
    save_webp(sf, os.path.join(OUT, thumb_name), (480, 640), quality=78)
    stills.append((full_name, thumb_name, f"{i:02d}A"))

# 3. Video poster (5:4 1000x800) + 3:4 cover thumb (720x960) + Drop card (1280x720) + OG preview (1200x630)
cov_5x4 = os.path.join(VID_DIR, "AFS_StoryV4d_IG_Cover_5x4.jpg")
cov_3x4 = os.path.join(VID_DIR, "AFS_StoryV4d_IG_Cover_3x4_1440x1920.jpg")
im5 = Image.open(cov_5x4).convert("RGB")
save_jpg(im5.resize((1000, 800), Image.LANCZOS), os.path.join(VID_OUT, "afs-the-inception.jpg"), quality=85)
im3 = Image.open(cov_3x4).convert("RGB")
save_jpg(im3.resize((720, 960), Image.LANCZOS), os.path.join(VID_OUT, "afs-the-inception-cover.jpg"), quality=85)

# Build 16:9 card.jpg & 1200x630 preview.jpg from Slide 1 + Slide 2 side-by-side darkroom strip
s1 = Image.open(slide_files[0]).convert("RGB")
s2 = Image.open(slide_files[1]).convert("RGB")
s3 = Image.open(slide_files[2]).convert("RGB")
trio = Image.new("RGB", (1440 * 3, 1920), (12, 11, 10))
trio.paste(s1, (0, 0))
trio.paste(s2, (1440, 0))
trio.paste(s3, (2880, 0))
# Center crop 16:9 (3413x1920) starting slightly left so cover + light-table filmstrip shine
card_crop = trio.crop((0, 0, 3413, 1920)).resize((1280, 720), Image.LANCZOS)
save_jpg(card_crop, os.path.join(OUT, "card.jpg"), quality=85)
og_crop = trio.crop((0, 0, 3657, 1920)).resize((1200, 630), Image.LANCZOS)
save_jpg(og_crop, os.path.join(OUT, "preview.jpg"), quality=86)

E_ = html.escape

def slide_tag(name, i):
    lazy = "" if i <= 2 else ' loading="lazy"'
    return (
        f'<a href="{name}" target="_blank" rel="noopener">'
        f'<img src="{name}" alt="{E_(f"The Inception carousel slide {i} of 8")}" width="1080" height="1440"{lazy} decoding="async">'
        f"</a>"
    )

def still_tag(full_name, thumb_name, code, i):
    return (
        f'<button type="button" class="frame" data-full="{full_name}" data-code="{code}" aria-label="Open frame {code}">'
        f'<img src="{thumb_name}" alt="{E_(f"Alamo Film Society Launch, Tungsten 2383 frame {code}")}" width="480" height="640" loading="lazy" decoding="async">'
        f'<span class="kk">{code} · KODAK 5219</span>'
        f"</button>"
    )

row_html = "\n".join(f"      {slide_tag(n, i)}" for i, n in enumerate(slides, 1))
grid_html = "\n".join(f"      {still_tag(f, t, c, i)}" for i, (f, t, c) in enumerate(stills, 1))

DESC = "Night one of the Alamo Film Society at Alamo City Studios (Dec 12, 2026). 5:4 recap film, 8-slide 35mm light-table strip, and 17 Tungsten 2383 press stills."

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>THE INCEPTION · ALAMO FILM SOCIETY · 0FF THE PRINT</title>
<meta name="description" content="{E_(DESC)}">
<link rel="canonical" href="https://0fftheprint.com/inception/">
<meta name="theme-color" content="#0c0b0a">
<meta property="og:type" content="website">
<meta property="og:site_name" content="0FF THE PRINT">
<meta property="og:title" content="THE INCEPTION · ALAMO FILM SOCIETY">
<meta property="og:description" content="{E_(DESC)}">
<meta property="og:url" content="https://0fftheprint.com/inception/">
<meta property="og:image" content="https://0fftheprint.com/inception/preview.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Inception: Alamo Film Society Launch Night at Alamo City Studios.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="../assets/favicon.svg">
<link rel="apple-touch-icon" href="../assets/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=Saira+Condensed:wght@800;900&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<!-- Built by posts_afs_1215.py from verified Dec 12, 2026 shoot files. Self-contained darkroom light-table edition. -->
<style>
:root{{
  --bg:#0c0b0a;
  --surface:#151310;
  --line:#2b2620;
  --ink:#f3ece0;
  --muted:#a59a89;
  --amber:#e9b86b;
  --amber-dim:rgba(233,184,107,.16);
  --oxide:#b9312a;
  --f-serif:'Cormorant Garamond',Georgia,serif;
  --f-display:'Saira Condensed',sans-serif;
  --f-body:'Inter',system-ui,sans-serif;
  --f-mono:'JetBrains Mono',monospace;
}}
*{{box-sizing:border-box}}
html{{background:var(--bg);-webkit-text-size-adjust:100%;text-size-adjust:100%}}
body{{
  margin:0;
  background:radial-gradient(ellipse 90% 55% at 50% 0%,rgba(233,184,107,.09),transparent 65%),var(--bg);
  color:var(--ink);
  font:15px/1.6 var(--f-body);
  -webkit-font-smoothing:antialiased;
}}
a{{color:inherit}}
.key{{
  position:fixed;left:max(12px,env(safe-area-inset-left,0px));top:max(8px,env(safe-area-inset-top,0px));z-index:50;
  display:inline-flex;align-items:center;gap:6px;min-width:82px;min-height:44px;padding:0 14px;border-radius:999px;
  background:linear-gradient(#2c2620,#191612);border:1px solid rgba(233,184,107,.28);
  box-shadow:0 4px 14px rgba(0,0,0,.6);color:var(--ink);font:700 12px/1 var(--f-body);
  letter-spacing:.08em;text-transform:uppercase;text-decoration:none;
}}
.key span{{font-size:18px;line-height:1;color:var(--amber)}}
.key:focus-visible,a:focus-visible,button:focus-visible,.row:focus-visible{{outline:2px solid var(--amber);outline-offset:3px}}
.wrap{{max-width:1180px;margin:0 auto;padding:calc(74px + env(safe-area-inset-top,0px)) 16px 56px}}
.kick{{
  font-family:var(--f-mono);font-size:11px;letter-spacing:.22em;text-transform:uppercase;
  color:var(--amber);margin:0;
}}
h1{{
  font-family:var(--f-serif);font-weight:700;font-size:clamp(54px,12vw,116px);
  line-height:.88;letter-spacing:-.02em;margin:10px 0 8px;color:var(--ink);
}}
.sub{{
  font-family:var(--f-display);font-weight:800;font-size:clamp(18px,3.2vw,28px);
  letter-spacing:.12em;text-transform:uppercase;color:var(--amber);margin:0 0 14px;
}}
.lede{{max-width:680px;color:var(--muted);margin:0 0 28px}}
.sec-h{{
  display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;
  border-top:1px solid var(--line);padding-top:22px;margin:40px 0 14px;
}}
.sec-h h2{{
  font-family:var(--f-display);font-weight:900;font-size:clamp(26px,4.5vw,40px);
  letter-spacing:.06em;text-transform:uppercase;margin:0;color:var(--ink);
}}
.sec-h .meta{{
  font-family:var(--f-mono);font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);
}}
.sec-h .meta a{{color:var(--amber);text-decoration:none}}

/* Film frame */
.film-box{{
  background:var(--surface);border:1px solid var(--line);padding:14px;max-width:740px;
  box-shadow:0 18px 46px rgba(0,0,0,.6);
}}
.film-sprockets{{
  display:flex;justify-content:space-between;gap:10px;padding:2px 4px 10px;
  font-family:var(--f-mono);font-size:10px;letter-spacing:.18em;color:var(--amber);opacity:.85;
}}
.film-box video{{
  display:block;width:100%;height:auto;aspect-ratio:5/4;background:#070605;
}}
.film-foot{{
  display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;padding-top:12px;
  font-family:var(--f-mono);font-size:11px;letter-spacing:.1em;color:var(--muted);
}}
.film-foot a{{color:var(--amber);text-decoration:none}}

/* Seamless swipe strip */
.row{{
  display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;
  scrollbar-width:thin;scrollbar-color:var(--amber) transparent;
  margin:0 -16px;padding:8px 16px 14px;gap:0;scroll-padding-inline:16px;
  background:linear-gradient(180deg,rgba(233,184,107,.06),transparent 24%,transparent 76%,rgba(233,184,107,.05));
}}
.row img{{display:block;width:min(84vw,440px);height:auto;aspect-ratio:3/4;background:#161310}}
.row a{{flex:none;scroll-snap-align:none;margin:0}}
.row a:first-child{{scroll-snap-align:start}}

/* Tungsten 2383 contact roll */
.roll{{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px;
}}
.frame{{
  appearance:none;border:1px solid var(--line);background:#12100d;padding:6px 6px 8px;
  text-align:left;cursor:pointer;color:inherit;transition:border-color .15s,transform .15s;
}}
.frame:hover{{border-color:var(--amber);transform:translateY(-2px)}}
.frame img{{display:block;width:100%;height:auto;aspect-ratio:3/4;background:#191612}}
.frame .kk{{
  display:block;margin-top:6px;font-family:var(--f-mono);font-size:10px;
  letter-spacing:.14em;color:var(--amber);opacity:.85;
}}

/* Lightbox */
.lb{{
  position:fixed;inset:0;z-index:9200;display:none;align-items:center;justify-content:center;
  background:rgba(7,6,5,.94);padding:20px;
}}
.lb.open{{display:flex}}
.lb-in{{position:relative;max-width:min(94vw,640px);max-height:92vh;display:flex;flex-direction:column;align-items:center;gap:10px}}
.lb-in img{{max-width:100%;max-height:80vh;width:auto;height:auto;border:1px solid var(--line);background:#0c0b0a}}
.lb-bar{{display:flex;align-items:center;justify-content:space-between;width:100%;font-family:var(--f-mono);font-size:11px;letter-spacing:.14em;color:var(--amber)}}
.lb-close{{
  appearance:none;border:1px solid rgba(233,184,107,.4);background:#1b1713;color:var(--ink);
  min-width:44px;min-height:44px;padding:0 14px;font:600 12px/1 var(--f-mono);letter-spacing:.1em;cursor:pointer;
}}
.foot{{
  margin-top:52px;padding-top:22px;border-top:1px solid var(--line);
  font-family:var(--f-mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);
  display:flex;flex-direction:column;gap:10px;
}}
.foot a{{color:var(--amber);text-decoration:none}}
@media (prefers-reduced-motion:reduce){{.row{{scroll-behavior:auto}}.frame{{transition:none}}}}
</style>
</head>
<body>
<a class="key" href="../" aria-label="Back to 0FF THE PRINT"><span aria-hidden="true">&lsaquo;</span>Home</a>
<main class="wrap">
  <p class="kick">Alamo City Studios &nbsp;·&nbsp; San Antonio, TX &nbsp;·&nbsp; Dec 12, 2026</p>
  <h1>The Inception</h1>
  <p class="sub">Alamo Film Society · Launch Night</p>
  <p class="lede">Night one of San Antonio's new film society at Alamo City Studios. Founding remarks in the courtyard, Victorian carolers in the lounge, control booth talks, and a packed room of working crew and local filmmakers.</p>

  <div class="sec-h">
    <h2>01 · The Recap Film</h2>
    <span class="meta">5:4 · 1:20 · <a href="../video/#afs-the-inception">Play on The Tape &rarr;</a></span>
  </div>
  <div class="film-box">
    <div class="film-sprockets">
      <span>KODAK 5219 · 5:4 MASTER</span>
      <span>SAN ANTONIO · 12.12.26</span>
    </div>
    <video controls playsinline preload="none" poster="../video/afs-1212/afs-the-inception.jpg" width="900" height="720">
      <source src="{VIDEO_URL}" type="video/mp4">
    </video>
    <div class="film-foot">
      <span>Cool-Clear 35mm grade · Story-first cut</span>
      <a href="../word/the-inception-alamo-film-society/">Read the full story &rarr;</a>
    </div>
  </div>

  <div class="sec-h">
    <h2>02 · Light-Table Strip</h2>
    <span class="meta">8 slides · swipe seamlessly · tap any slide for full size</span>
  </div>
  <div class="row" role="region" aria-label="The Inception, 8 carousel slides" tabindex="0">
{row_html}
  </div>

  <div class="sec-h">
    <h2>03 · Roll 01 (Tungsten 2383)</h2>
    <span class="meta">17 press stills · tap any frame to inspect</span>
  </div>
  <div class="roll" id="roll">
{grid_html}
  </div>

  <div class="foot">
    <div><a href="../word/the-inception-alamo-film-society/">Read the story on The Word &rarr;</a> &nbsp;·&nbsp; <a href="../video/#afs-the-inception">Watch on The Tape &rarr;</a></div>
    <div>Shot, edited, and graded by Gianni Ortiz (<a href="https://instagram.com/vamppsych">@vamppsych</a>) for 0FF THE PRINT &nbsp;·&nbsp; <a href="https://instagram.com/alamofilmsociety">@alamofilmsociety</a></div>
  </div>
</main>

<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Frame viewer">
  <div class="lb-in">
    <div class="lb-bar"><span id="lb-code">01A</span><button type="button" class="lb-close" id="lb-close">CLOSE</button></div>
    <img id="lb-img" src="" alt="">
  </div>
</div>
<script>
(function(){{
  var lb=document.getElementById('lb'),img=document.getElementById('lb-img'),code=document.getElementById('lb-code'),btn=document.getElementById('lb-close');
  function close(){{lb.classList.remove('open');img.src='';}}
  document.getElementById('roll').addEventListener('click',function(e){{
    var b=e.target.closest('button.frame'); if(!b) return;
    img.src=b.dataset.full; img.alt='Alamo Film Society Launch, frame '+b.dataset.code;
    code.textContent='ROLL 01 · FRAME '+b.dataset.code+' · TUNGSTEN 2383';
    lb.classList.add('open'); btn.focus();
  }});
  btn.addEventListener('click',close);
  lb.addEventListener('click',function(e){{if(e.target===lb)close();}});
  document.addEventListener('keydown',function(e){{if(e.key==='Escape'&&lb.classList.contains('open'))close();}});
}})();
</script>
</body>
</html>
'''

assert "–" not in page and "—" not in page, "no en or em dashes on the site"
with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
    f.write(page)

# 4. Update content/drops.json (lead with THE INCEPTION)
dp = os.path.join(ROOT, "content", "drops.json")
d = json.load(open(dp, encoding="utf-8"))
row = {
    "up": "2026-12-15",
    "title": "THE INCEPTION: ALAMO FILM SOCIETY",
    "line": "Night one at Alamo City Studios: 5:4 recap film, 8-slide 35mm light-table strip, and 17 Tungsten 2383 press stills.",
    "link": "inception/",
    "thumb": "inception/card.jpg",
    "go": "open the roll",
}
d["items"] = [row] + [it for it in d["items"] if it.get("link") != row["link"]]
with open(dp, "w", encoding="utf-8") as f:
    f.write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")

# 5. Update content/video.json (lead with afs-the-inception)
vp = os.path.join(ROOT, "content", "video.json")
v = json.load(open(vp, encoding="utf-8"))
vrow = {
    "slug": "afs-the-inception",
    "title": "The Inception",
    "kind": "CUT",
    "line": "Night one of the Alamo Film Society at Alamo City Studios: courtyard speeches, booth talks, and carolers in the lounge.",
    "src": VIDEO_URL,
    "poster": "afs-1212/afs-the-inception.jpg",
    "thumb": "afs-1212/afs-the-inception-cover.jpg",
    "w": 900,
    "h": 720,
    "dur": "1:20",
    "from": "ALAMO FILM SOCIETY · Alamo City Studios",
    "link": "inception/",
    "date": "2026-12-12",
    "up": "2026-12-15",
}
v["items"] = [vrow] + [it for it in v["items"] if it.get("slug") != vrow["slug"]]
with open(vp, "w", encoding="utf-8") as f:
    f.write(json.dumps(v, indent=2, ensure_ascii=False) + "\n")

total_kb = sum(os.path.getsize(os.path.join(OUT, fn)) for fn in os.listdir(OUT)) // 1024
print(f"inception page built: {len(slides)} slides, {len(stills)} stills, {total_kb} KB; drops.json={len(d['items'])}, video.json={len(v['items'])}")
