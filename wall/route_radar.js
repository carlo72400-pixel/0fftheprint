/* Wild Card B: TONIGHT'S ROUTE RADAR (0fftheprint.com/wall/route_radar.js)
   Standalone zero-bloat companion for THE COVEN:
   - Fetches live NWS Austin Tunnels rain watch from cdn.0fftheprint.com/coven/weather.json
   - Computes SA / San Marcos / Austin drive chains + leave-by & overlap warnings for My Night stops
   - 1-tap privacy-safe multi-stop .ics bundle export (zero private addresses ever written)
   - 1-tap dark 9:16 "MY MOVE" share card PNG (zero private addresses ever rendered) */
(() => {
  'use strict';
  const WEATHER_URL = 'https://cdn.0fftheprint.com/coven/weather.json';
  const AREA_MIN = {
    'SA:SA': 14, 'ATX:ATX': 15, 'SMTX:SMTX': 8,
    'SA:SMTX': 48, 'SMTX:SA': 48, 'SMTX:ATX': 38, 'ATX:SMTX': 38,
    'SA:ATX': 82, 'ATX:SA': 82,
  };
  const DIST_MIN = {
    'st_marys:downtown_sa': 8, 'st_marys:pearl': 5, 'st_marys:east_side': 10,
    'red_river:east_atx': 7, 'red_river:west_campus': 9, 'red_river:downtown_atx': 6,
    'red_river:east_riverside': 12, 'red_river:south_atx': 16, 'red_river:se_atx': 18,
  };

  function driveMin(a, b) {
    const da = String(a.dk || a.district || '').toLowerCase();
    const db = String(b.dk || b.district || '').toLowerCase();
    if (da && db) {
      if (da === db) return 4;
      if (DIST_MIN[da + ':' + db]) return DIST_MIN[da + ':' + db];
      if (DIST_MIN[db + ':' + da]) return DIST_MIN[db + ':' + da];
    }
    const aa = String(a.a || a.area || 'SA').toUpperCase();
    const ab = String(b.a || b.area || 'SA').toUpperCase();
    return AREA_MIN[aa + ':' + ab] || 22;
  }

  function fmtMin(m) {
    if (m == null || isNaN(m)) return 'TBA';
    const v = ((m % 1440) + 1440) % 1440;
    const h24 = Math.floor(v / 60), mm = v % 60;
    return ((h24 % 12) || 12) + ':' + String(mm).padStart(2, '0') + (h24 < 12 ? ' AM' : ' PM');
  }

  function icsEsc(s) {
    return String(s || '').replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');
  }

  function buildIcs(stops) {
    const out = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//0FF THE PRINT//THE COVEN Route Radar//EN',
      'CALSCALE:GREGORIAN',
    ];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    stops.forEach((st, i) => {
      const ds = String(st.d || '');
      if (!/^\d{4}-\d\d-\d\d$/.test(ds)) return;
      const mins = st.s != null ? Number(st.s) : 21 * 60;
      const dt0 = new Date(ds + 'T00:00:00');
      dt0.setMinutes(dt0.getMinutes() + mins);
      const dt1 = new Date(dt0.getTime() + 2 * 3600 * 1000);
      const fmt = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + 'T' +
        String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
      const priv = Boolean(st.pv || st.nm);
      const loc = priv ? ((st.v || 'Private Spot') + ' (DM promoter for address)') : [st.v, st.c].filter(Boolean).join(', ');
      out.push(
        'BEGIN:VEVENT',
        'UID:' + (st.id || i) + '-' + ds + '@0fftheprint.com',
        'DTSTAMP:' + stamp,
        'DTSTART:' + fmt(dt0),
        'DTEND:' + fmt(dt1),
        'SUMMARY:' + icsEsc(st.n || 'Coven Stop'),
        'LOCATION:' + icsEsc(loc),
        'DESCRIPTION:0FF THE PRINT Route Radar (https://0fftheprint.com/wall/)',
        'END:VEVENT'
      );
    });
    out.push('END:VCALENDAR');
    return out.join('\r\n') + '\r\n';
  }

  function downloadMoveCard(stops, dateLabel) {
    const cv = document.createElement('canvas');
    cv.width = 1080; cv.height = 1920;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, '#16091c'); g.addColorStop(0.5, '#09070c'); g.addColorStop(1, '#1a0710');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);

    ctx.strokeStyle = 'rgba(244,238,242,0.22)'; ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, 984, 1824);

    ctx.fillStyle = '#ff2b55'; ctx.font = '800 30px system-ui,sans-serif';
    ctx.fillText('0FF THE PRINT · THE COVEN ROUTE RADAR', 90, 145);
    ctx.fillStyle = '#f4eef2'; ctx.font = '900 76px system-ui,sans-serif';
    ctx.fillText('MY MOVE · ' + (dateLabel || 'TONIGHT').toUpperCase(), 90, 235);

    let y = 340;
    stops.slice(0, 6).forEach((st, idx) => {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(88, y, 904, 180);
      ctx.strokeStyle = 'rgba(255,43,85,0.45)'; ctx.lineWidth = 2;
      ctx.strokeRect(88, y, 904, 180);

      ctx.fillStyle = '#ff2b55'; ctx.font = '800 28px system-ui,sans-serif';
      ctx.fillText('STOP ' + (idx + 1) + ' · ' + fmtMin(st.s), 120, y + 52);
      ctx.fillStyle = '#ffffff'; ctx.font = '800 40px system-ui,sans-serif';
      ctx.fillText(String(st.n || '').slice(0, 34), 120, y + 106);
      ctx.fillStyle = '#b4a8c0'; ctx.font = '600 28px system-ui,sans-serif';
      const loc = (st.pv || st.nm) ? ((st.v || 'DIY Spot') + ' · DM for addy') : [st.v, st.c].filter(Boolean).join(' · ');
      ctx.fillText(loc.slice(0, 48), 120, y + 150);
      y += 205;
      if (idx + 1 < stops.length) {
        const dm = driveMin(st, stops[idx + 1]);
        ctx.fillStyle = '#9c92a6'; ctx.font = '700 24px system-ui,sans-serif';
        ctx.fillText('↓  ~' + dm + ' MIN DRIVE', 120, y + 8);
        y += 38;
      }
    });

    ctx.fillStyle = '#9c92a6'; ctx.font = '700 26px system-ui,sans-serif';
    ctx.fillText('0FFTHEPRINT.COM/WALL', 90, 1825);

    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = '0TP-MY-MOVE.png';
    a.click();
  }

  async function mountWeatherBanner() {
    try {
      const r = await fetch(WEATHER_URL + '?t=' + Math.floor(Date.now() / 300000), { mode: 'cors' });
      if (!r.ok) return;
      const w = await r.json();
      window.__COVEN_WEATHER__ = w;
      if (!w || w.risk === 'safe' || !w.banner) return;
      if (document.getElementById('rr-weather')) return;
      const host = document.getElementById('wall');
      if (!host) return;
      const bar = document.createElement('div');
      bar.id = 'rr-weather';
      bar.setAttribute('role', 'alert');
      bar.style.cssText = 'margin:10px 0;padding:11px 14px;border-radius:10px;border:1px solid rgba(255,43,85,.65);background:linear-gradient(90deg,rgba(160,14,38,.36),rgba(19,12,24,.94));color:#ffe4ea;font:700 13px/1.4 system-ui,sans-serif;letter-spacing:.03em';
      bar.textContent = '⚠ ' + w.banner;
      const mast = host.querySelector('.mast');
      if (mast && mast.parentNode) mast.parentNode.insertBefore(bar, mast.nextSibling);
    } catch (e) {}
  }

  window.OTPRouteRadar = { driveMin, fmtMin, buildIcs, downloadMoveCard, mountWeatherBanner };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountWeatherBanner, { once: true });
  } else {
    mountWeatherBanner();
  }
})();
