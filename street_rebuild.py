#!/usr/bin/env python3
"""Rebuild THE STREET (the front page, index.html + street/) whenever what it shows has changed.

The front page is BUILT, never hand-edited: the street kit (outside the repo, in Drive) reads this repo's stories, nights,
music, roster and videos and writes index.html and the files under street/. So the page is a snapshot, and a new night or
a pulled frame would not show on it until somebody remembered to run the kit. This helper is that somebody. Every script
that changes what the street shows calls it last (newevent.py, newstory.py, videos.py, takedown.py, framewall.py, stamp.py):

    import street_rebuild; street_rebuild.rebuild("a new night")

or by hand:  /usr/bin/python3 street_rebuild.py            (add --force to rebuild even when nothing changed)

Rules it keeps:
  - it NEVER fails the caller: no kit, a kit error, a timeout, anything, is one printed line and the page stays as it was
  - it only rebuilds when an input changed since the last good build (a fingerprint kept in the kit folder), so calling it
    twice, or from two scripts in a row, costs nothing the second time
  - it never commits and never pushes: it only writes index.html and street/ in the working tree
The kit folder comes from OTP_STREET_KIT, else KIT below. OTP_STREET_REBUILD=0 turns the whole thing off.

Sprint 11/30 upgrades (preserved automatically on every rebuild):
  1. Desktop centerpiece -> "Latest from the house" built live from drops.json, events/events.json, video.json, desk.json
  2. Coven public teaser -> live aggregate counts + 3 pre-vetted public-venue-only peek flyers (zero addresses/co-ops/private)
  3. Externalized cache-busted CSS/JS/data under street/ -> index.html under ~50 KB (down from 1.17 MB)
  4. Street UI fixes -> desktop footer gap, 900px modal fit (Love Bites, Box Office, The Stand), Photo Booth contrast, 390px ticker
"""
import datetime
import glob
import hashlib
import html
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
KIT_CANDIDATES = [
    "/Users/vmp/Google Drive/My Drive/3_MY_WORLD/0FF THE PRINT/0ff-the-print/the-street/_build/site-build-2026-11-12",
    "/Users/vmp/Library/CloudStorage/GoogleDrive-carlo72400@gmail.com/My Drive/3_MY_WORLD/0FF THE PRINT/0ff-the-print/the-street/_build/site-build-2026-11-12",
    "/Users/vmp/Google Drive/My Drive/03_PROJECTS/0ff-the-print/the-street/_build/site-build-2026-11-12",
]
KIT = next((p for p in KIT_CANDIDATES if os.path.isdir(p)), KIT_CANDIDATES[0])
PY = "/usr/bin/python3"          # the Mac's own Python: it has Pillow, which the kit needs

# what the street is built from, inside the repo
INPUTS = ["content/desk.json", "content/frames.json", "content/music.json", "content/rotation.json", "content/roster.json",
          "content/video.json", "events/events.json", "stamp.py", "supabase-config.js", "assets/js/desk.js",
          "reliquary/index.html", "content/drops.json", "street/coven-teaser.json", "wallpapers/dec18/manifest.json", "street_rebuild.py"]
GLOBS = ["word/*/index.html", "events/*/data.json"]

OFF = re.compile(r"fill[- ]a[- ]bag|thrift|warehouse", re.I)
BRAND_CUT = re.compile(r"\bcommercials?\b|\bfor brands?\b|\bbrand (?:video|spot|cut)s?\b|\bclient\b", re.I)
PRIVACY_BAN = re.compile(
    r"\b\d{2,5}\s+[A-Za-z]+\s+(?:st|street|ave|avenue|rd|road|dr|drive|ln|lane|blvd|ct|way|pl|trl|cir|pkwy|hwy)\b"
    r"|co-?op|backyard|private|house party",
    re.I,
)
E = lambda t: html.escape(str(t or ""), quote=True)


def kit_dir():
    return os.environ.get("OTP_STREET_KIT") or KIT


def _mark(path):
    try:
        st = os.stat(path)
        return f"{st.st_size}:{int(st.st_mtime)}"
    except OSError:
        return "-"


def fingerprint(kit):
    """one hash over every input: the repo's data files (by content for the small ones, size and time for the many) and the kit's own code and data"""
    h = hashlib.sha256()
    for rel in INPUTS:
        p = os.path.join(ROOT, rel)
        h.update(rel.encode())
        h.update(hashlib.sha256(open(p, "rb").read()).digest() if os.path.exists(p) else b"-")
    for g in GLOBS:
        for p in sorted(glob.glob(os.path.join(ROOT, g))):
            h.update((os.path.relpath(p, ROOT) + _mark(p)).encode())
    for p in sorted(glob.glob(os.path.join(kit, "machine-tools", "*"))):
        base = os.path.basename(p)
        if os.path.isfile(p) and base.endswith((".py", ".js", ".css", ".html")) or base in ("ft_flyers.json",):
            h.update((base + _mark(p)).encode())
    h.update(_mark(os.path.join(kit, "..", "house_days.json")).encode())
    h.update(_mark(os.path.join(kit, "street", "s", "ft-flyers.webp")).encode())
    return h.hexdigest()


def _state_file(kit):
    return os.path.join(kit, ".site_build_state.json")


def _clean_text(s):
    s = re.sub(r"<[^>]+>", "", str(s or ""))
    s = html.unescape(s).replace("\u2014", ", ").replace("\u2013", "-")
    return re.sub(r"\s+", " ", s).strip()


def _iso_from_mmddyy(s):
    m = re.match(r"^(\d\d)\.(\d\d)\.(\d\d)$", str(s or "").strip())
    if not m:
        return ""
    return f"20{m.group(3)}-{m.group(1)}-{m.group(2)}"


def _build_latest_house(site_root, limit=5):
    """Merge content/drops.json, events/events.json, content/video.json and content/desk.json newest-first."""
    from PIL import Image

    cand = []

    def ok_target(rel):
        path = rel.split("#", 1)[0].split("?", 1)[0]
        full = os.path.join(site_root, path)
        return os.path.exists(full) and (not path.endswith("/") or os.path.exists(os.path.join(full, "index.html")))

    def ok_img(rel):
        if not rel or "://" in rel:
            return None
        full = os.path.join(site_root, rel)
        if not os.path.exists(full):
            return None
        try:
            w, h = Image.open(full).size
        except OSError:
            return None
        return (rel, w, h)

    # 1. content/drops.json
    dp = os.path.join(site_root, "content", "drops.json")
    if os.path.exists(dp):
        for it in json.load(open(dp, encoding="utf-8")).get("items", []):
            title = _clean_text(it.get("title"))
            line = _clean_text(it.get("line"))
            link = str(it.get("link") or "").lstrip("/")
            up = str(it.get("up") or "")
            if not title or not link or not re.match(r"^\d{4}-\d\d-\d\d$", up):
                continue
            if OFF.search(title + " " + line + " " + link) or not ok_target(link):
                continue
            im = ok_img(str(it.get("thumb") or "").lstrip("/"))
            if not im:
                continue
            kind = "COMIC" if link.startswith("reliquary/") and link != "reliquary/" else "DROP"
            grp = title.split(":")[0].strip().lower()[:14]
            cand.append({"date": up, "prio": 0, "kind": kind, "t": title, "dek": line, "href": link,
                         "img": im[0], "iw": im[1], "ih": im[2], "key": link, "group": grp})

    # 2. events/events.json
    ep = os.path.join(site_root, "events", "events.json")
    if os.path.exists(ep):
        for it in json.load(open(ep, encoding="utf-8")).get("items", []):
            title = _clean_text(it.get("title"))
            slug = str(it.get("slug") or "")
            if not title or not slug or OFF.search(title + " " + slug):
                continue
            link = f"events/{slug}/"
            if not ok_target(link):
                continue
            up = str(it.get("up") or it.get("date") or "")
            if not re.match(r"^\d{4}-\d\d-\d\d$", up):
                continue
            im = ok_img("events/" + str(it.get("cover") or "").lstrip("/"))
            if not im:
                continue
            cnt = it.get("count") or 0
            dek = f"{cnt} photos from the night." if cnt else "Photos from the night."
            cand.append({"date": up, "prio": 1, "kind": "NIGHT", "t": title, "dek": dek, "href": link,
                         "img": im[0], "iw": im[1], "ih": im[2], "key": link, "group": "night:" + slug})

    # 3. content/video.json
    vp = os.path.join(site_root, "content", "video.json")
    if os.path.exists(vp):
        seen_frm = set()
        for it in json.load(open(vp, encoding="utf-8")).get("items", []):
            title = _clean_text(it.get("title"))
            frm = _clean_text(it.get("from"))
            line = _clean_text(it.get("line"))
            slug = str(it.get("slug") or "")
            if not title or not slug or OFF.search(title + " " + frm + " " + slug) or BRAND_CUT.search(frm):
                continue
            if not ok_target("video/"):
                continue
            up = str(it.get("up") or it.get("date") or "")
            if not re.match(r"^\d{4}-\d\d-\d\d$", up):
                continue
            fkey = frm.split("\u00b7")[0].strip().lower() or slug
            if fkey in seen_frm:
                continue
            th = str(it.get("thumb") or it.get("poster") or "").lstrip("/")
            im = ok_img("video/" + th) if th else None
            if not im:
                continue
            seen_frm.add(fkey)
            dur = str(it.get("dur") or "").strip()
            dek = (f"{dur} \u00b7 {line}" if dur and line else line or frm)
            cand.append({"date": up, "prio": 2, "kind": "VIDEO", "t": title, "dek": dek, "href": f"video/#{slug}",
                         "img": im[0], "iw": im[1], "ih": im[2], "key": "video/" + slug, "group": "vid:" + fkey})

    # 4. content/desk.json
    sp = os.path.join(site_root, "content", "desk.json")
    if os.path.exists(sp):
        for i, it in enumerate(json.load(open(sp, encoding="utf-8")).get("items", [])):
            title = _clean_text(it.get("title"))
            dek = _clean_text(it.get("dek"))
            link = str(it.get("link") or "").lstrip("/")
            iso = _iso_from_mmddyy(it.get("date"))
            if not title or not link or not iso or OFF.search(title + " " + link) or not ok_target(link):
                continue
            im = ok_img(str(it.get("thumb") or "").lstrip("/"))
            if not im:
                continue
            cand.append({"date": iso, "prio": 3, "kind": "STORY", "t": title, "dek": dek, "href": link,
                         "img": im[0], "iw": im[1], "ih": im[2], "key": link, "group": "story:" + link, "story_i": i})

    cand.sort(key=lambda x: (x["date"], -x["prio"]), reverse=True)
    out, seen_key, seen_grp = [], set(), set()
    for it in cand:
        if it["key"] in seen_key or it["group"] in seen_grp:
            continue
        seen_key.add(it["key"])
        seen_grp.add(it["group"])
        y, m, d = (int(x) for x in it["date"].split("-"))
        dt = datetime.date(y, m, d)
        it["day_short"] = dt.strftime("%b %-d").upper()
        it["day_full"] = dt.strftime("%A").upper() + " \u00b7 " + dt.strftime("%b %-d").upper()
        out.append(it)
        if len(out) >= limit:
            break
    assert out, "latest_house(): found no live items"
    return out


def _render_latest_house(items):
    """Build the upgraded desktop centerpiece (<article class='dk-paper' id='dk-paper'>)."""
    lead = items[0]
    pic = (
        f'<span class="dk-pic"><picture><source media="(min-width:900px)" srcset="{E(lead["img"])}">'
        f'<img alt="" width="{lead["iw"]}" height="{lead["ih"]}" decoding="async"></picture></span>'
    )
    lead_html = (
        f'<a class="dk-hl dk-lead" href="{E(lead["href"])}" aria-label="{E(lead["kind"])}: {E(lead["t"])}">'
        f'<span class="dk-tags"><i class="dk-news">{E(lead["kind"])}</i><i class="dk-k">{E(lead["day_short"])}</i></span>'
        f'<span class="dk-t">{E(lead["t"])}</span>{pic}'
        f'<span class="dk-dek">{E(lead["dek"])}</span></a>'
    )
    rows = []
    for it in items[1:]:
        th = (
            f'<span class="dk-th"><picture><source media="(min-width:900px)" srcset="{E(it["img"])}">'
            f'<img alt="" width="{it["iw"]}" height="{it["ih"]}" loading="lazy" decoding="async"></picture></span>'
        )
        rows.append(
            f'<li><a class="dk-hl dk-row" href="{E(it["href"])}" aria-label="{E(it["kind"])}: {E(it["t"])}">'
            f'{th}<span class="dk-rmeta"><span class="dk-d">{E(it["day_short"])}</span>'
            f'<small class="dk-rkind">{E(it["kind"])}</small></span>'
            f'<b>{E(it["t"])}</b><em aria-hidden="true">&rsaquo;</em></a></li>'
        )
    return (
        '<article class="dk-paper dk-house" id="dk-paper" aria-labelledby="dk-pn">'
        '<header class="dk-mast"><b class="dk-pn" id="dk-pn">Latest from the house</b>'
        f'<p class="dk-line"><span>{E(lead["day_full"])}</span><span>{len(items)} LIVE DROPS</span></p></header>'
        + lead_html
        + f'<ol class="dk-more">{"".join(rows)}</ol>'
        '<a class="dk-all" href="take/">Everything from the house <span aria-hidden="true">&rsaquo;</span></a>'
        '</article>'
    )


def _snapshot_preserved_street_files(site_root, kit):
    """Hold coven-teaser.json, coven peeks, and Love Bites C1 wallpaper pack in memory so build_street.py cleanup cannot erase them."""
    rels = ["coven-teaser.json", "s/coven-peek-1.webp", "s/coven-peek-2.webp", "s/coven-peek-3.webp", "img/c-C1.webp"]
    c1_dir = os.path.join(site_root, "street", "v", "C1")
    if os.path.isdir(c1_dir):
        for fn in sorted(os.listdir(c1_dir)):
            if fn.endswith(".webp"):
                rels.append(f"v/C1/{fn}")
    snap = {}
    for rel in rels:
        for base in (os.path.join(site_root, "street"), os.path.join(kit, "street")):
            p = os.path.join(base, rel)
            if os.path.exists(p):
                snap[rel] = open(p, "rb").read()
                break
    return snap


def _inject_love_bites_c1(doc, site_root):
    """Inject slot C1 (Dec 18 Darkroom Wallpaper Pack) into Love Bites shelf C and ITEMS before script extraction."""
    mp = os.path.join(site_root, "wallpapers", "dec18", "manifest.json")
    if not os.path.exists(mp):
        return doc
    m = json.load(open(mp, encoding="utf-8"))
    items = m.get("items") or []
    if not items:
        return doc
    c1_h8 = m.get("c1_img_hash") or "dec18"
    slot_html = (
        '<button class="slot" type="button" data-code="C1" '
        f'aria-label="C1. Dec 18 Darkroom. Wallpaper pack, {len(items)} screens for phone and 4K desktop. New.">'
        '<span class="stand"><span class="pkg pk-blister"><span class="hole"></span>'
        f'<span class="phone"><img data-src="street/img/c-C1.webp?v={E(c1_h8)}" alt="" width="360" height="480" loading="lazy"></span>'
        '<span class="gloss"></span></span><span class="coil" aria-hidden="true"></span></span>'
        '<span class="lab"><b>C1</b><i>WALLPAPER</i><em class="new">NEW</em></span></button>'
    )
    anchor_slot = '<div class="shelf s3 lb-ctr" role="group" aria-label="Shelf C"><button class="slot" type="button" data-code="C2"'
    if anchor_slot in doc and 'c-C1.webp' not in doc:
        doc = doc.replace(
            anchor_slot,
            '<div class="shelf s3 lb-ctr" role="group" aria-label="Shelf C">' + slot_html + '<button class="slot" type="button" data-code="C2"',
            1,
        )
    c1_obj = {
        "t": "DEC 18 DARKROOM",
        "k": "page",
        "pk": "blister",
        "w": "WALLPAPER",
        "what": f"WALLPAPER \u00b7 {len(items)} SCREENS",
        "verb": "Pop it out",
        "cnt": len(items),
        "img": "c-C1",
        "view": "swipe",
        "hint": "wallpaper",
        "pages": [it["v_url"] for it in items],
        "caps": [it["cap"] for it in items],
        "go": "wallpapers/#dec18",
        "goT": "Save in 4K",
        "goL": "Save the Dec 18 Darkroom pack, phone and 4K desktop",
        "rc": [-1] * len(items),
    }
    anchor_item = '"C2": {"t": "LOCK SCREENS"'
    if anchor_item in doc and '"DEC 18 DARKROOM"' not in doc:
        c1_json = '"C1": ' + json.dumps(c1_obj, ensure_ascii=False) + ', '
        doc = doc.replace(anchor_item, c1_json + anchor_item, 1)
    return doc


def _restore_preserved_street_files(site_root, snap):
    for rel, blob in snap.items():
        dst = os.path.join(site_root, "street", rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        open(dst, "wb").write(blob)


def _load_coven_teaser(site_root):
    p = os.path.join(site_root, "street", "coven-teaser.json")
    if not os.path.exists(p):
        return None
    raw = open(p, encoding="utf-8").read()
    assert not PRIVACY_BAN.search(raw), "Privacy check failed on coven-teaser.json"
    return json.loads(raw)


def _render_coven_teaser_html(teaser, site_root):
    """Build the public-safe Coven teaser strip (counts + 3 public-venue peek cards) shown right before Log in / Join."""
    c = teaser["counts"]
    peeks_html = []
    for pk in teaser.get("peeks", [])[:3]:
        img_rel = pk["img"]  # street/s/coven-peek-N.webp
        full = os.path.join(site_root, img_rel)
        assert os.path.exists(full), f"Missing coven peek thumb: {full}"
        h8 = hashlib.sha256(open(full, "rb").read()).hexdigest()[:8]
        peeks_html.append(
            f'<figure class="ft-tpeek">'
            f'<img data-src="{E(img_rel)}?v={h8}" alt="{E(pk["title"])} at {E(pk["venue"])}, {E(pk["city"])}" width="240" height="320" loading="lazy" decoding="async">'
            f'<figcaption><b>{E(pk["venue"])}</b><small>{E(pk["city"])} &middot; {E(pk["date"])}</small></figcaption>'
            f'</figure>'
        )
    return (
        '<div class="ft-teaser" id="ft-teaser" aria-label="Inside The Coven right now">'
        f'<p class="ft-tcounts" data-cvn-counts><b>{c["tonight"]}</b> TONIGHT <i>&middot;</i> '
        f'<b>{c["flyers"]}</b> FLYERS <i>&middot;</i> <b>{c["screenings"]}</b> SCREENINGS</p>'
        f'<div class="ft-tpeeks">{"".join(peeks_html)}</div>'
        '<p class="ft-tnote">Public venues preview. Log in with Instagram for the full wall.</p>'
        '</div>'
    )


SPRINT_CSS = r"""
/* ===== SPRINT 11/30: LATEST FROM THE HOUSE + COVEN TEASER + STREET UI FIXES ===== */
/* 1. Desktop "Latest from the house" centerpiece (dark glass harmony + crisp row thumbnails) */
.mapv[data-desk] .dk-paper.dk-house{background:linear-gradient(180deg,#1a1324 0%,#120d1a 100%)!important;color:#f3eef9!important;
  box-shadow:0 0 0 1.5px rgba(190,240,255,.35),0 18px 42px rgba(0,0,0,.6)!important;border-radius:14px!important;padding:12px 14px 8px!important}
.mapv[data-desk] .dk-house .dk-pn{font:400 clamp(26px,3.3vh,36px)/1.02 var(--f-black)!important;color:#fff6fc!important;
  border-bottom:2px solid rgba(255,156,198,.38)!important;padding-bottom:6px!important;letter-spacing:.01em}
.mapv[data-desk] .dk-house .dk-line{border-bottom:1px solid rgba(190,240,255,.2)!important;color:#cfc4dd!important;padding:5px 0!important}
.mapv[data-desk] .dk-house a.dk-hl,.mapv[data-desk] .dk-house a.dk-all{text-decoration:none;color:inherit}
.mapv[data-desk] .dk-house .dk-lead{padding:10px 0 9px!important}
.mapv[data-desk] .dk-house .dk-news{background:#ff3d7f!important;color:#fff!important}
.mapv[data-desk] .dk-house .dk-k{background:#271e36!important;color:#e7ddf4!important;box-shadow:inset 0 0 0 1px rgba(190,240,255,.28)}
.mapv[data-desk] .dk-house .dk-t{color:#ffffff!important;font:700 clamp(20px,2.8vh,28px)/1.08 var(--f-text)!important;letter-spacing:-.01em!important}
.mapv[data-desk] .dk-house .dk-pic{border-radius:8px;box-shadow:0 0 0 1.5px rgba(190,240,255,.3)!important;background:#0e0914!important}
.mapv[data-desk] .dk-house .dk-dek{color:#d5cae2!important;font:400 13.5px/1.38 var(--f-text)!important;font-style:normal!important}
.mapv[data-desk] .dk-house .dk-more{border-top:1px solid rgba(190,240,255,.22)!important}
.mapv[data-desk] .dk-house .dk-more li{border-bottom:1px solid rgba(255,255,255,.1)!important}
.mapv[data-desk] .dk-house .dk-more li:last-child{border-bottom:0!important}
.mapv[data-desk] .dk-house .dk-more .dk-row{display:grid!important;grid-template-columns:46px minmax(0,1fr) auto!important;
  grid-template-rows:auto auto!important;column-gap:10px!important;row-gap:2px!important;align-items:center!important;
  min-height:50px!important;padding:5px 4px!important;border-radius:8px;transition:background-color .12s}
.mapv[data-desk] .dk-house .dk-more .dk-row:hover,.mapv[data-desk] .dk-house .dk-more .dk-row:focus-visible{background:rgba(255,106,168,.13)!important}
.mapv[data-desk] .dk-house .dk-th{grid-column:1;grid-row:1/3;display:block;width:46px;height:40px;border-radius:6px;overflow:hidden;
  background:#1d1529;box-shadow:0 0 0 1px rgba(190,240,255,.28)}
.mapv[data-desk] .dk-house .dk-th picture,.mapv[data-desk] .dk-house .dk-th img{display:block;width:100%;height:100%;object-fit:cover}
.mapv[data-desk] .dk-house .dk-rmeta{grid-column:2;grid-row:1;display:flex;align-items:center;gap:6px;min-width:0}
.mapv[data-desk] .dk-house .dk-rmeta .dk-d{display:inline-block!important;grid-row:auto!important;font:400 15px/1 var(--f-lcd)!important;color:#ffd479!important;letter-spacing:.04em}
.mapv[data-desk] .dk-house .dk-rmeta .dk-rkind{grid-column:auto!important;font:700 9.5px/1 "Oswald",var(--f-text)!important;letter-spacing:.12em!important;
  color:#d9f5ff!important;background:rgba(90,224,208,.18);padding:2px 5px;border-radius:3px}
.mapv[data-desk] .dk-house .dk-more .dk-row b{grid-column:2!important;grid-row:2!important;font:600 14.5px/1.18 var(--f-text)!important;color:#fff!important;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mapv[data-desk] .dk-house .dk-more .dk-row em{grid-column:3!important;grid-row:1/3!important;color:#ff84b7!important}
.mapv[data-desk] .dk-house .dk-all{color:#d8cde6!important}
.mapv[data-desk] .dk-house .dk-all:hover{color:#fff!important}

/* 2. Coven Public Teaser inside #st-in-coven (right before Log in / Join) */
.ft-teaser{position:relative;z-index:1;padding:10px 4cqw 8px;background:linear-gradient(180deg,#110818 0%,#190c24 100%);
  border-bottom:1px solid rgba(79,224,200,.28);box-shadow:inset 0 0 0 2px rgba(242,205,92,.22),0 0 0 3px var(--ft-ink)}
#st-in-coven.member .ft-teaser{display:none}
.ft-tcounts{margin:0 0 8px;padding:6px 8px;border-radius:8px;background:rgba(79,224,200,.1);border:1px solid rgba(79,224,200,.36);
  text-align:center;font:700 max(11px,2.9cqw)/1.2 "Oswald",var(--f-text);letter-spacing:.1em;color:#e8fffb}
.ft-tcounts b{color:#5ae0d0;font-weight:700}
.ft-tcounts i{font-style:normal;opacity:.6;margin:0 4px}
.ft-tpeeks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.ft-tpeek{position:relative;margin:0;border-radius:8px;overflow:hidden;background:#0e0814;aspect-ratio:3/4;
  box-shadow:0 0 0 1.5px rgba(242,205,92,.45),0 4px 12px rgba(0,0,0,.5)}
.ft-tpeek img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 25%}
.ft-tpeek figcaption{position:absolute;left:0;right:0;bottom:0;padding:18px 6px 6px;
  background:linear-gradient(transparent,rgba(8,4,14,.92) 48%,rgba(8,4,14,.98));display:flex;flex-direction:column;gap:2px}
.ft-tpeek b{font:700 max(10.5px,2.7cqw)/1.1 var(--f-text);color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ft-tpeek small{font:600 max(9.5px,2.3cqw)/1.1 var(--f-text);color:#7fe6d6;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ft-tnote{margin:7px 0 0;text-align:center;font:500 max(11px,2.6cqw)/1.3 var(--f-text);color:#cfc4dc}

/* 3. UI Bug Fix C: Photo Booth (and all machines) dark-on-dark sound icon + dim helper copy */
.st-in .rm-snd svg{stroke:#f3fbff!important}
.st-in .rm-snd .on{opacity:.42}
.st-in .rm-snd[aria-pressed="true"] .on{opacity:1}
.st-in .try,.st-in-sheet.pb .try,.pb-after .try{color:#efe7f7!important;font-weight:500}

/* 4. UI Bug Fix D: Mobile (390px) jukebox NOW PLAY... ticker clipping inside its frame */
.dl .sg.ticker,.mp-stx .sg.ticker{padding:0 .7cqw!important;box-sizing:border-box!important;display:flex!important;align-items:center!important;overflow:hidden!important}
.dl .sg.ticker .tk-run,.mp-stx .sg.ticker .tk-run{align-items:center;height:100%}
.dl .sg.ticker .tk-run b,.mp-stx .sg.ticker .tk-run b{font-size:clamp(9.5px,2.65cqw,13.5px)!important;line-height:1!important;letter-spacing:.05em!important;padding-right:2.2cqw!important}
@media (max-width:899px) and (prefers-reduced-motion:no-preference){
  .dl .sg.ticker .tk-run,.mp-stx .sg.ticker .tk-run{animation:ticker 14s linear infinite!important}
}
@media (prefers-reduced-motion:reduce){
  .dl .sg.ticker .tk-run,.mp-stx .sg.ticker .tk-run{max-width:100%;overflow:hidden}
  .dl .sg.ticker .tk-run b:first-child,.mp-stx .sg.ticker .tk-run b:first-child{overflow:hidden;text-overflow:ellipsis;padding-right:0!important}
}

/* 5. UI Bug Fix A: Desktop footer collision (PICK A PLACE TO SEE WHAT IS INSIDE IT vs Portfolio at 1200px-1920px) */
@media (min-width:1180px){
  .mapv[data-desk="B"] .dk-foot{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:2px 16px!important;white-space:nowrap}
  .mapv[data-desk="B"] .dk-foot a{white-space:nowrap;min-height:32px!important}
}
@media (min-width:1180px) and (max-width:1579px){
  /* Board is 700-890px: stack idle prompt cleanly above footer links so there is zero collision at 1200px-1440px */
  .mapv[data-desk="B"]{--dock:108px}
  .mapv[data-desk="B"] .mp-legend{padding-bottom:calc(var(--dock) + 42px)!important}
  .mapv[data-desk="B"] .dk-slot{width:100%!important;bottom:38px!important;height:var(--dock)!important}
  .mapv[data-desk="B"] .dk-idle{bottom:6px!important;left:0!important;white-space:nowrap}
  .mapv[data-desk="B"] .dk-foot{bottom:0!important;justify-self:end!important}
}
@media (min-width:1580px){
  /* Wide board >= 890px: side-by-side with guaranteed >= 32px gap before Portfolio */
  .mapv[data-desk="B"] .dk-slot{width:calc(100% - 448px)!important;bottom:0!important}
  .mapv[data-desk="B"] .dk-idle{bottom:8px!important;left:0!important;padding-right:16px!important;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mapv[data-desk="B"] .dk-foot{justify-self:end!important;gap:2px 18px!important}
}

/* 6. UI Bug Fix B: 900px laptop modal vertical overflow on Love Bites, Box Office, and The Stand */
@media (min-width:900px){
  /* Box Office: pin rows height with internal scroll + compact top/bottom so My Collection & Sound fit above 900px fold */
  #st-in-box .st-in-sheet.bx{padding-top:12px!important;padding-bottom:20px!important}
  #st-in-box .bx-stage{padding-top:4px!important}
  #st-in-box .bx-top{padding-top:8px!important;padding-bottom:10px!important}
  #st-in-box .bx-screen{top:8px!important;padding:14px 16px 0!important}
  #st-in-box .bx-scr{--bx-room:min(410px,calc(100vh - 380px))!important}
  #st-in-box .bx-now{padding:10px 6px 12px!important;gap:3px!important}
  #st-in-box .bx-now b{font-size:22px!important}
  #st-in-box .bx-rows{max-height:calc(100vh - 220px)!important;overflow-y:auto!important;overscroll-behavior:contain;scrollbar-width:thin;padding:12px 0 14px!important;gap:12px!important}
  #st-in-box .bx-after{margin-top:10px!important}
}
@media (min-width:900px) and (max-height:980px){
  /* Love Bites: scale machine smoothly to viewport height so PUSH + My Collection + Sound sit above the 900px fold */
  #st-in-bites .st-in-sheet{padding-top:10px!important;padding-bottom:20px!important}
  #st-in-bites .machine{max-width:min(380px,calc((100vh - 110px) * 0.45))!important;padding:8px 8px 0!important}
  #st-in-bites .head{padding:6px 8px 5px!important}
  #st-in-bites .glass{padding:6px 7px 3px 10px!important}
  #st-in-bites .shelf{padding-top:4px!important;margin-bottom:4px!important}
  #st-in-bites .bin{height:44px!important}
  #st-in-bites .after{max-width:min(380px,calc((100vh - 110px) * 0.45))!important;margin-top:10px!important;padding-inline:0!important}

  /* The Stand: scale machine + base so BACK ISSUES + My Collection + Sound sit above the 900px fold */
  #st-in-stand .st-in-sheet.nb{padding-top:10px!important;padding-bottom:20px!important}
  #st-in-stand .nb-stage{max-width:min(350px,calc((100vh - 150px) * 0.46))!important}
  #st-in-stand .nb-lower{height:22cqw!important;margin-top:6px!important}
  #st-in-stand .nb-kick{margin-top:6px!important;min-height:26px!important}
  #st-in-stand .nb-base{height:68px!important}
  #st-in-stand .nb-post{height:50px!important}
  #st-in-stand .nb-bundle{height:64px!important}
  #st-in-stand .nb-after{max-width:min(350px,calc((100vh - 150px) * 0.46))!important;margin-top:10px!important}
}
"""


COVEN_LIVE_JS = r"""
/* ---- COVEN PUBLIC TEASER LIVE COUNTS (Sprint 11/30): reads street/coven-teaser.json and keeps tonight/flyers/screenings fresh ---- */
(() => {
  const T = %%COVEN_TEASER_CFG%%;
  if (!T || !T.counts) return;
  const p2 = n => String(n).padStart(2, '0');
  const d = new Date(), iso = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const byDay = T.by_day || {}, byFilm = T.by_day_film || {};
  const hasDay = Object.prototype.hasOwnProperty.call(byDay, iso);
  const tonight = hasDay ? byDay[iso] : (T.counts.tonight || 0);
  const flyers = T.counts.flyers || 0;
  let screenings = T.counts.screenings || 0;
  if (Object.keys(byFilm).length) {
    const rem = Object.keys(byFilm).filter(k => k >= iso).reduce((a, k) => a + (byFilm[k] || 0), 0);
    if (rem > 0) screenings = rem;
  }
  const summary = tonight + ' TONIGHT \u00b7 ' + flyers + ' FLYERS \u00b7 ' + screenings + ' SCREENINGS';
  document.querySelectorAll('[data-cvn-line]').forEach(el => { el.textContent = summary; });
  document.querySelectorAll('.mp-row[data-id="door"] .mp-new').forEach(el => { el.hidden = false; });
  document.querySelectorAll('[data-cvn-counts]').forEach(el => {
    el.innerHTML = '<b>' + tonight + '</b> TONIGHT <i>&middot;</i> <b>' + flyers + '</b> FLYERS <i>&middot;</i> <b>' + screenings + '</b> SCREENINGS';
  });
  const li = document.querySelector('.dk-tonight li[data-dk="fly"]');
  if (li) {
    li.hidden = false;
    const nEl = li.querySelector('[data-dk="fly-n"]'), tEl = li.querySelector('[data-dk="fly-t"]');
    if (nEl) nEl.textContent = String(tonight);
    if (tEl) tEl.textContent = 'tonight \u00b7 ' + flyers + ' flyers \u00b7 ' + screenings + ' screenings';
  }
})();
"""


def _write_hashed(dst_root, filename, content_str):
    blob = content_str.encode("utf-8")
    h8 = hashlib.sha256(blob).hexdigest()[:8]
    open(os.path.join(dst_root, filename), "wb").write(blob)
    return h8


def apply_sprint_upgrades(site_root):
    """Apply Sprint 11/30 upgrades + externalize CSS/JS/data cleanly on the freshly built index.html."""
    page_path = os.path.join(site_root, "index.html")
    dst_root = os.path.join(site_root, "street")
    doc = open(page_path, encoding="utf-8").read()

    # 1. Replace desktop centerpiece with live "Latest from the house"
    latest_items = _build_latest_house(site_root, limit=5)
    latest_html = _render_latest_house(latest_items)
    m_paper = re.search(r'<article class="dk-paper" id="dk-paper"[^>]*>.*?</article>', doc, re.S)
    assert m_paper, "sprint_upgrade: could not locate #dk-paper desktop centerpiece"
    doc = doc[:m_paper.start()] + latest_html + doc[m_paper.end():]

    # 2. Wire Coven public teaser into THE COVEN row, TONIGHT panel, and #st-in-coven modal
    teaser = _load_coven_teaser(site_root)
    if teaser:
        c = teaser["counts"]
        summary_html = f'{c["tonight"]} TONIGHT &middot; {c["flyers"]} FLYERS &middot; {c["screenings"]} SCREENINGS'
        doc, n_row = re.subn(
            r'<i class="mp-new" data-new="door"(?:\s+hidden)?><i>[^<]*</i><u>[^<]*</u></i>',
            f'<i class="mp-new" data-new="door"><i>INSIDE</i><u data-cvn-line>{summary_html}</u></i>',
            doc,
            count=1,
        )
        assert n_row == 1, f"sprint_upgrade: coven row .mp-new not found ({n_row})"
        teaser_html = _render_coven_teaser_html(teaser, site_root)
        anchor = '<div class="ft-mem" role="group"'
        assert doc.count(anchor) == 1, "sprint_upgrade: coven .ft-mem anchor not found"
        doc = doc.replace(anchor, teaser_html + anchor, 1)

    # 2b. Inject Love Bites C1 (Dec 18 Darkroom Wallpaper Pack) into Shelf C + ITEMS
    doc = _inject_love_bites_c1(doc, site_root)

    # 3. Patch desk.js click/flyer handlers cleanly inside the built script before extraction
    old_hl_click = (
        "  $$('.dk-hl').forEach(b => b.addEventListener('click', () => {\n"
        "    if (!st()) { console.error('the front page: the street is not ready'); return; }\n"
        "    turnTo = +b.dataset.i || 0;\n"
        "    st().go('stand', b);\n"
        "  }));"
    )
    new_hl_click = (
        "  $$('button.dk-hl').forEach(b => b.addEventListener('click', () => {\n"
        "    if (!st()) { console.error('the front page: the street is not ready'); return; }\n"
        "    turnTo = +b.dataset.i || 0;\n"
        "    st().go('stand', b);\n"
        "  }));"
    )
    if old_hl_click in doc:
        doc = doc.replace(old_hl_click, new_hl_click, 1)

    old_all_click = "$$('.dk-tn, .dk-all').forEach(b => b.addEventListener('click', () => {"
    new_all_click = "$$('button.dk-tn, button.dk-all').forEach(b => b.addEventListener('click', () => {"
    if old_all_click in doc:
        doc = doc.replace(old_all_click, new_all_click, 1)

    old_lift = "  $$('.dk-hl, .dk-all').forEach(b => lift(b, 'stand'));"
    new_lift = "  $$('button.dk-hl, button.dk-all').forEach(b => lift(b, 'stand'));"
    if old_lift in doc:
        doc = doc.replace(old_lift, new_lift, 1)

    # Prevent old stale flyer counter in desk.js from hiding THE COVEN live counts
    old_fly_call = "  try { flyers(); } catch (e) { console.error('the wide screen: the flyers would not count', e); }"
    new_fly_call = "  /* Coven live teaser counts are updated by street-app.js */"
    if old_fly_call in doc:
        doc = doc.replace(old_fly_call, new_fly_call, 1)

    # 4. Extract the large Frutiger Evil <style> block + append SPRINT_CSS -> street/street-app.css
    styles = list(re.finditer(r"<style[^>]*>(.*?)</style>", doc, re.S))
    assert len(styles) >= 2, f"sprint_upgrade: expected >=2 style blocks, got {len(styles)}"
    big_style = max(styles, key=lambda m: len(m.group(1)))
    app_css = big_style.group(1) + "\n" + SPRINT_CSS
    # Because street-app.css sits inside street/, rewrite url("street/...") -> url("...") so relative paths stay exact
    app_css = re.sub(r"""url\(\s*(["']?)street/""", r"url(\1", app_css)
    h_css = _write_hashed(dst_root, "street-app.css", app_css)
    doc = doc[:big_style.start()] + f'<link rel="stylesheet" href="street/street-app.css?v={h_css}">' + doc[big_style.end():]

    # 5. Extract the hidden machine modals & viewers HTML -> street/street-insides.js
    # Everything from <div class="st-in" id="st-in-booth" right up to <div class="hands tk-sent" (or <template id="st-auth">)
    m_in_start = re.search(r'<div class="st-in" id="st-in-booth"', doc)
    m_in_end = re.search(r'<template id="st-auth">', doc)
    assert m_in_start and m_in_end and m_in_end.start() > m_in_start.start(), "sprint_upgrade: could not locate hidden insides range"
    insides_html = doc[m_in_start.start():m_in_end.start()]
    insides_js = (
        "/* THE STREET hidden machine modals & viewers (mounted synchronously before street-app.js) */\n"
        "(() => {\n"
        "  const m = document.getElementById('st-insides-mount');\n"
        "  if (!m) return;\n"
        f"  m.insertAdjacentHTML('beforebegin', {json.dumps(insides_html, ensure_ascii=False)});\n"
        "  m.remove();\n"
        "})();\n"
    )
    h_ins = _write_hashed(dst_root, "street-insides.js", insides_js)
    doc = doc[:m_in_start.start()] + '<div id="st-insides-mount"></div>\n' + doc[m_in_end.start():]

    # 6. Extract inline body scripts (and split ROOMS_DATA JSON into street/street-data.js) -> street/street-app.js
    body_idx = doc.index("<body>")
    head_part, body_part = doc[:body_idx], doc[body_idx:]
    # Find non-src scripts in body AFTER <template id="st-auth">...</template>
    tpl_end = body_part.index("</template>") + len("</template>")
    pre_scripts, post_tpl = body_part[:tpl_end], body_part[tpl_end:]
    script_matches = list(re.finditer(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", post_tpl, re.S))
    assert len(script_matches) >= 4, f"sprint_upgrade: expected >=4 inline body scripts, got {len(script_matches)}"

    rooms_data_json = None
    chunks = []
    for sm in script_matches:
        code = sm.group(1).strip()
        if rooms_data_json is None and code.startswith("(() => {\n  const D = {"):
            m_d = re.match(r"^\(\(\) => \{\n  const D = (\{.*?\});\n", code, re.S)
            if not m_d:
                # Find the end of the single-line JSON assignment
                nl = code.index("\n", len("(() => {\n  const D = "))
                line = code[len("(() => {\n  const D = "):nl]
                assert line.endswith(";"), "sprint_upgrade: ROOMS_DATA line did not end with ;"
                rooms_data_json = line[:-1]
                code = "(() => {\n  const D = window.__ROOMS_DATA;\n" + code[nl + 1:]
            else:
                rooms_data_json = m_d.group(1)
                code = "(() => {\n  const D = window.__ROOMS_DATA;\n" + code[m_d.end():]
        chunks.append(code)

    assert rooms_data_json is not None, "sprint_upgrade: failed to extract ROOMS_DATA payload"
    # Validate JSON parses cleanly
    json.loads(rooms_data_json)
    data_js = "/* THE STREET machine data payload */\nwindow.__ROOMS_DATA = " + rooms_data_json + ";\n"
    h_data = _write_hashed(dst_root, "street-data.js", data_js)

    if teaser:
        teaser_cfg = json.dumps(
            {"counts": teaser["counts"], "by_day": teaser.get("by_day", {}), "by_day_film": teaser.get("by_day_film", {})},
            ensure_ascii=False,
            separators=(",", ":"),
        )
        chunks.append(COVEN_LIVE_JS.replace("%%COVEN_TEASER_CFG%%", teaser_cfg).strip())

    app_js = ";\n\n".join(chunks) + "\n"
    h_js = _write_hashed(dst_root, "street-app.js", app_js)

    # Replace the inline scripts in post_tpl with external cache-busted script tags
    first_s, last_s = script_matches[0].start(), script_matches[-1].end()
    ext_tags = (
        f'<script src="street/street-insides.js?v={h_ins}"></script>\n'
        f'<script src="street/street-data.js?v={h_data}"></script>\n'
        f'<script src="street/street-app.js?v={h_js}"></script>'
    )
    post_tpl = post_tpl[:first_s] + ext_tags + post_tpl[last_s:]
    doc = head_part + pre_scripts + post_tpl

    # Safety checks on final HTML
    assert "\u2013" not in doc and "\u2014" not in doc, "sprint_upgrade: em/en dash found in final index.html"
    open(page_path, "w", encoding="utf-8").write(doc)
    kb = os.path.getsize(page_path) / 1024.0
    print(f"sprint_upgrade: index.html={kb:.1f} KB | latest={latest_items[0]['t']!r} ({len(latest_items)} items) | css={h_css} ins={h_ins} data={h_data} js={h_js}")


def rebuild(why="", force=False):
    """Rebuild the street for THIS repo if anything it shows has changed. Returns True when it rebuilt. Never raises."""
    tag = "street:"
    try:
        # 11/17/26 his call: the site is UNDER CONSTRUCTION while the street is rebuilt from found assets. index.html is the
        # construction page and must stay it. Delete UNDER_CONSTRUCTION in the repo root, then run this with --force, to reopen.
        if os.path.exists(os.path.join(ROOT, "UNDER_CONSTRUCTION")):
            print(f"{tag} the front page is UNDER CONSTRUCTION (UNDER_CONSTRUCTION in the repo root): not rebuilt"
                  + (f" ({why})" if why else "") + ". index.html stays the construction page.")
            return False
        if os.environ.get("OTP_STREET_REBUILD") == "0":
            print(f"{tag} rebuild is switched off (OTP_STREET_REBUILD=0). The front page is as it was.")
            return False
        kit = kit_dir()
        builder = os.path.join(kit, "machine-tools", "build_street.py")
        if not os.path.exists(builder):
            print(f"{tag} NOT rebuilt, the street kit is not on this machine ({kit}). The front page is as it was.")
            return False
        fp = fingerprint(kit)
        state = {}
        try:
            state = json.load(open(_state_file(kit), encoding="utf-8"))
        except (OSError, ValueError):
            state = {}
        page = os.path.join(ROOT, "index.html")
        page_now = hashlib.sha256(open(page, "rb").read()).hexdigest() if os.path.exists(page) else ""
        last = state.get(ROOT) or {}
        if not force and last.get("inputs") == fp and last.get("page") == page_now:
            print(f"{tag} up to date, nothing it shows has changed" + (f" ({why})" if why else "") + ".")
            return False
        snap = _snapshot_preserved_street_files(ROOT, kit)
        r = subprocess.run([PY, builder, kit, "--site", ROOT], capture_output=True, text=True, timeout=900)
        if r.returncode != 0:
            _restore_preserved_street_files(ROOT, snap)
            tail = (r.stderr.strip().splitlines() or ["no message"])[-1][:300]
            print(f"{tag} NOT rebuilt, the kit stopped: {tail}. The front page is as it was. Run it by hand to see: {PY} street_rebuild.py --force")
            return False
        _restore_preserved_street_files(ROOT, snap)
        apply_sprint_upgrades(ROOT)
        line = next((l for l in r.stdout.splitlines() if l.startswith("site: index.html")), "site: built")
        page_now = hashlib.sha256(open(page, "rb").read()).hexdigest()
        state[ROOT] = {"inputs": fingerprint(kit), "page": page_now}
        try:
            json.dump(state, open(_state_file(kit), "w", encoding="utf-8"), indent=1)
        except OSError as e:
            print(f"{tag} rebuilt, but the kit folder would not take its note ({e}); the next call rebuilds again.")
        print(f"{tag} REBUILT the front page" + (f" ({why})" if why else "") + f". {line[6:]}. Not committed, not pushed.")
        return True
    except Exception as e:          # the caller's own work is done by now: never take it down with us
        print(f"{tag} NOT rebuilt ({type(e).__name__}: {e}). The front page is as it was.")
        return False


if __name__ == "__main__":
    rebuild("by hand", force="--force" in sys.argv)
    sys.exit(0)
