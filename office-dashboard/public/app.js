/* Ackermann GARAGE — Tokyo Midnight Pixel Office Monitor (frontend controller)
 * Connects live SSE (/api/events) + /api/state fallback to PixelScene canvas,
 * PARTY roster, Top HUD, 31D Calendar, Exports & MP4 Player, Memory & Logs,
 * +1 Day Quota Shift modal, and Quick-Command Dock. Zero external dependencies.
 */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const STATUS_META = {
    published:         { label: 'PUBLISHED',  color: '#ffc94a', th: 'ลงแล้ว' },
    scheduled:         { label: 'SCHEDULED',  color: '#ffb000', th: 'ตั้งเวลาแล้ว' },
    ready_for_review:  { label: 'REVIEW',     color: '#2de2e6', th: 'รอเจ้าของตรวจ' },
    producing:         { label: 'PRODUCING',  color: '#ff2e63', th: 'กำลังตัดต่อ' },
    approved:          { label: 'APPROVED',   color: '#39ff88', th: 'อนุมัติแล้ว' },
    scripted:          { label: 'SCRIPTED',   color: '#9b5cff', th: 'มีสคริปต์แล้ว' },
    calendar_approved: { label: 'CAL OK',     color: '#4e5d82', th: 'อนุมัติปฏิทิน' },
    planned:           { label: 'PLANNED',    color: '#2e354a', th: 'วางแผนไว้' },
    blocked:           { label: 'BLOCKED',    color: '#ff4f4f', th: 'ติดขัด' },
    skipped:           { label: 'SKIPPED',    color: '#59617a', th: 'ข้าม' },
  };

  const AGENT_ACCENT = {
    acker: '#ffc94a',
    strategist: '#9b5cff',
    editor: '#ff2e63',
    monitor: '#2de2e6',
  };

  const QUICK_COMMANDS = [
    { tag: 'PUBLISH', label: 'ยืนยัน', cmd: 'ยืนยัน' },
    { tag: 'QUEUE',   label: 'เช็กคิววันนี้', cmd: 'สรุปสถานะคิววันนี้และพรุ่งนี้ให้หน่อย' },
    { tag: 'SCRIPT',  label: 'ขอดูสคริปต์ D+1', cmd: 'ขอดูสคริปต์ของคลิปพรุ่งนี้หน่อย' },
    { tag: 'EDIT',    label: 'เริ่มตัด D+1 เลย', cmd: 'เริ่มผลิตและเรนเดอร์คลิปของวันพรุ่งนี้ได้เลย' },
    { tag: 'QUOTA',   label: 'เลื่อนแผน +1 วัน', cmd: 'โควต้าเต็ม ขอเลื่อนแผนที่ยังไม่ลงทั้งหมดออกไป +1 วัน' },
    { tag: 'REPORT',  label: 'สรุปยอดเดือนนี้', cmd: 'สรุปความคืบหน้าปฏิทินเดือนนี้และคลิปที่เผยแพร่แล้ว' },
  ];

  // ───────── helpers ─────────
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clip = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const fmtBytes = (b) => {
    if (!b) return '—';
    if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
    if (b >= 1024) return (b / 1024).toFixed(0) + ' KB';
    return b + ' B';
  };
  const fmtBkkShort = (iso) => {
    if (!iso) return '—';
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return String(iso);
    const d = new Date(ms + 7 * 3600 * 1000);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
  };
  function bkkNowParts(ms) {
    const d = new Date(ms + 7 * 3600 * 1000);
    const p = (n) => String(n).padStart(2, '0');
    return {
      date: `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`,
      time: `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`,
    };
  }
  function countdownTo(hh, mm, nowMs) {
    const { date } = bkkNowParts(nowMs);
    let target = Date.parse(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+07:00`);
    if (target <= nowMs) target += 86400000;
    const s = Math.max(0, Math.round((target - nowMs) / 1000));
    const p = (n) => String(n).padStart(2, '0');
    return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  async function copyText(text, label = 'คัดลอกแล้ว') {
    const str = String(text ?? '');
    if (!str) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(str);
      } else {
        throw new Error('fallback');
      }
      showToast(`✓ ${label}`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast(`✓ ${label}`); }
      catch { showToast('⚠ คัดลอกไม่สำเร็จ'); }
      ta.remove();
    }
  }

  function getSidecarToken() {
    try {
      if (window.sidecar && window.sidecar.token) return String(window.sidecar.token);
      const q = new URLSearchParams(location.search).get('token');
      if (q) return q;
    } catch { /* ignore */ }
    return '';
  }

  // ───────── pixel portrait renderer (matches scene.js palettes) ─────────
  const PORTRAIT_TPL = [
    '...hhhh...',
    '..hhhhhh..',
    '..hhhhhh..',
    '..hssssh..',
    '..sesses..',
    '..ssssss..',
    '...ssss...',
    '..ttaatt..',
    '.tttaattt.',
    '.tttaattt.',
  ];
  const BOT_PORTRAIT = [
    '....a.....',
    '....r.....',
    '..wwwwww..',
    '.wvvvvvvw.',
    '.wvvvvvvw.',
    '..wwwwww..',
    '...dddd...',
    '.wwddddww.',
    '.w.dddd.w.',
    '...dddd...',
  ];
  const PORTRAIT_PAL = {
    acker:      { bg: '#131829', h: '#17110d', s: '#e9b48e', e: '#1a1410', t: '#1f2a44', a: '#ffc94a' },
    strategist: { bg: '#191329', h: '#3b2617', s: '#d9a07a', e: '#1a1410', t: '#3b2a5c', a: '#9b5cff' },
    editor:     { bg: '#241019', h: '#0f0f12', s: '#c98d66', e: '#1a1410', t: '#c8102e', a: '#f4f6fb' },
    monitor:    { bg: '#0c1d24', a: '#9aa3b5', r: '#ff2e63', w: '#d8dee9', v: '#2de2e6', d: '#8a93a3' },
  };

  function drawPortrait(cv, id) {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const W = cv.width, H = cv.height;
    const pal = PORTRAIT_PAL[id] || PORTRAIT_PAL.acker;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    // subtle pixel grid
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

    const tpl = id === 'monitor' ? BOT_PORTRAIT : PORTRAIT_TPL;
    const s = Math.max(2, Math.floor(Math.min(W, H) / 12));
    const ox = Math.floor((W - 10 * s) / 2);
    const oy = Math.floor((H - 10 * s) / 2) + Math.floor(s * 0.4);
    for (let r = 0; r < tpl.length; r++) {
      for (let c = 0; c < tpl[r].length; c++) {
        const ch = tpl[r][c];
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
    // signature accessories
    if (id === 'acker') {
      ctx.fillStyle = '#2b2f3d';
      ctx.fillRect(ox + 2 * s, oy + 1 * s, 6 * s, s);
      ctx.fillRect(ox + 2 * s, oy + 3 * s, s, 2 * s);
      ctx.fillRect(ox + 3 * s, oy + 5 * s, 2 * s, s);
      ctx.fillStyle = '#ffc94a';
      ctx.fillRect(ox + 4 * s, oy + 7 * s, 2 * s, s);
    } else if (id === 'strategist') {
      ctx.fillStyle = '#2de2e6';
      ctx.fillRect(ox + 2 * s, oy, 6 * s, 2 * s);
      ctx.fillStyle = '#127b82';
      ctx.fillRect(ox + 6 * s, oy + s, 3 * s, s);
      ctx.fillStyle = '#11131a';
      ctx.fillRect(ox + 2 * s, oy + 4 * s, 6 * s, s);
      ctx.fillStyle = '#9fefff';
      ctx.fillRect(ox + 3 * s, oy + 4 * s, s, s);
      ctx.fillRect(ox + 6 * s, oy + 4 * s, s, s);
    } else if (id === 'editor') {
      ctx.fillStyle = '#111318';
      ctx.fillRect(ox + 2 * s, oy, 6 * s, s);
      ctx.fillRect(ox + 1 * s, oy + 3 * s, 2 * s, 3 * s);
      ctx.fillRect(ox + 7 * s, oy + 3 * s, 2 * s, 3 * s);
      ctx.fillStyle = '#2de2e6';
      ctx.fillRect(ox + 1 * s, oy + 4 * s, s, s);
    } else if (id === 'monitor') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 4 * s, oy + 3 * s, 2 * s, 2 * s);
    }
  }

  // ───────── app state ─────────
  let state = null;
  let clockOffsetMs = 0;
  let focusedAgent = null;
  let activeTab = 'office';
  let lastTickerSig = '';
  const bubbleEls = new Map();

  // ───────── modal ─────────
  function openModal(html) {
    const modal = $('#modal');
    const card = $('#modalCard');
    if (!modal || !card) return;
    card.innerHTML = `<button class="modal-x" type="button" data-close aria-label="Close">✕</button>${html}`;
    modal.hidden = false;
  }
  function closeModal() {
    const modal = $('#modal');
    const card = $('#modalCard');
    if (!modal) return;
    const vid = card && card.querySelector('video');
    if (vid) { try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch { /* */ } }
    modal.hidden = true;
    if (card) card.innerHTML = '';
  }

  // ───────── stage sizing & speech bubbles ─────────
  function resizeStage() {
    const stage = $('#stage');
    const cv = $('#scene');
    if (!stage || !cv) return;
    const avail = Math.max(320, stage.clientWidth - 14);
    // crisp integer multiple when possible, else exact 16:9 fit
    let w = 960;
    if (avail >= 1440) w = 960;
    else if (avail >= 960) w = 960;
    else w = Math.floor(avail / 16) * 16;
    const h = Math.round((w * 270) / 480);
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
  }

  function updateBubbles(positions) {
    const wrap = $('#bubbles');
    const cv = $('#scene');
    if (!wrap || !cv || !state) return;
    const compact = cv.clientWidth < 680;
    const byId = Object.fromEntries((state.agents || []).map((a) => [a.id, a]));
    // Smart anti-overlap stagger when multiple agents sit side-by-side on the lounge sofa
    const sorted = [...positions].sort((a, b) => a.x - b.x);
    const yLift = {};
    for (let i = 0; i < sorted.length; i++) {
      let lift = 0;
      for (let j = 0; j < i; j++) {
        const dx = Math.abs(sorted[i].x - sorted[j].x);
        const dy = Math.abs((sorted[i].y - lift) - (sorted[j].y - (yLift[sorted[j].id] || 0)));
        if (dx < 85 && dy < 24) lift += 24;
      }
      yLift[sorted[i].id] = lift;
    }
    for (const p of positions) {
      const a = byId[p.id];
      if (!a) continue;
      let el = bubbleEls.get(p.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'bub';
        el.dataset.agent = p.id;
        el.innerHTML = `<div class="bn"><span></span><em></em></div><div class="bt"></div>`;
        el.addEventListener('click', (e) => { e.stopPropagation(); focusAndInspect(p.id); });
        wrap.appendChild(el);
        bubbleEls.set(p.id, el);
      }
      const accent = AGENT_ACCENT[p.id] || '#2de2e6';
      el.style.setProperty('--c', accent);
      const clampedX = Math.max(58, Math.min(422, p.x));
      const adjustedY = Math.max(24, p.y - 4 - (yLift[p.id] || 0));
      el.style.left = `${((clampedX / 480) * 100).toFixed(2)}%`;
      el.style.top = `${((adjustedY / 270) * 100).toFixed(2)}%`;
      el.classList.toggle('compact', compact);
      el.classList.toggle('walking', Boolean(p.moving));
      const bn = el.querySelector('.bn span');
      const bs = el.querySelector('.bn em');
      const bt = el.querySelector('.bt');
      if (bn.textContent !== a.name) bn.textContent = a.name;
      const stTxt = String(a.state || 'idle').toUpperCase();
      if (bs.textContent !== stTxt) bs.textContent = stTxt;
      const taskTxt = clip(a.currentTask || '', 38);
      if (bt.textContent !== taskTxt) bt.textContent = taskTxt;
    }
  }

  function focusAndInspect(id) {
    focusedAgent = id;
    if (window.PixelScene) window.PixelScene.focus(id);
    $$('.agent').forEach((b) => b.classList.toggle('focus', b.dataset.agent === id));
    openAgentModal(id);
  }

  // ───────── top HUD & clocks ─────────
  function tickClocks() {
    const now = Date.now() + clockOffsetMs;
    const bkk = bkkNowParts(now);
    const clk = $('#clock');
    const cdt = $('#clockDate');
    const cde = $('#cdEdit');
    const cdp = $('#cdPub');
    if (clk) clk.textContent = bkk.time;
    if (cdt) cdt.textContent = bkk.date;
    if (cde) cde.textContent = countdownTo(19, 30, now);
    if (cdp) cdp.textContent = countdownTo(18, 30, now);
  }

  function renderTopbar(st) {
    const cal = st.calendar || {};
    const pub = cal.publishedCount ?? 0;
    const tot = cal.total || 31;
    $('#pubCount').textContent = `${pub}/${tot}`;
    $('#calId').textContent = cal.active?.calendarId || '—';
    $('#pubFill').style.width = `${Math.min(100, (pub / tot) * 100).toFixed(1)}%`;

    const cellsEl = $('#pubCells');
    const items = cal.items || [];
    if (cellsEl) {
      cellsEl.style.gridTemplateColumns = `repeat(${tot}, 1fr)`;
      cellsEl.innerHTML = Array.from({ length: tot }, (_, i) => {
        const it = items[i];
        const cls = it?.status === 'ready_for_review' ? 'rev' : it?.status === 'producing' ? 'prod' : '';
        const tip = it ? `Day ${it.day} (${it.publishDate}): ${it.status} — ${it.title}` : `Day ${i + 1}`;
        return `<i class="${cls}" title="${esc(tip)}"></i>`;
      }).join('');
    }

    const sw = st.swarm || {};
    const badge = $('#swarmBadge');
    if (badge) {
      const working = (sw.members || []).filter((m) => m.state === 'working').length;
      if (sw.active) {
        badge.innerHTML = `SWARM · <b>${working} WORKING</b> / ${(sw.members || []).length} ROSTER`;
      } else if (st.cronLog?.available && st.cronLog.nextCron) {
        badge.innerHTML = `CRON · <b>${esc(st.cronLog.nextCron.label)} BKK</b> (in ${esc(st.cronLog.nextCron.inLabel)})`;
      } else {
        badge.innerHTML = `STUDIO · <b>STANDBY</b>`;
      }
    }
  }

  // ───────── left PARTY roster & next D+1 card ─────────
  function renderParty(st) {
    const list = $('#partyList');
    if (list) {
      list.innerHTML = (st.agents || []).map((a) => `
        <button class="agent ${focusedAgent === a.id ? 'focus' : ''}" type="button" data-agent="${esc(a.id)}">
          <canvas width="44" height="44" data-portrait="${esc(a.id)}"></canvas>
          <div>
            <div class="nm">${esc(a.name)} <span class="badge st-${esc(a.state)}">${esc(a.state)}</span></div>
            <div class="rl">${esc(a.role)}</div>
            <div class="tk">${esc(a.currentTask)}</div>
          </div>
        </button>
      `).join('');
      $$('canvas[data-portrait]', list).forEach((cv) => drawPortrait(cv, cv.dataset.portrait));
      $$('.agent', list).forEach((btn) => {
        btn.addEventListener('click', () => focusAndInspect(btn.dataset.agent));
      });
    }

    const nextCard = $('#nextCard');
    const nd = st.calendar?.nextD1 || st.calendar?.nextUnpublished;
    if (nextCard) {
      if (nd) {
        const sm = STATUS_META[nd.status] || { label: nd.status, color: '#8790a8' };
        nextCard.innerHTML = `
          <h4>NEXT D+1 · ${esc(nd.publishDate)}</h4>
          <div class="t">Day ${esc(nd.day)} · ${esc(nd.title)}</div>
          <div class="m">
            <span class="badge" style="color:${sm.color}">${esc(sm.label)}</span>
            ${nd.series ? ` · ${esc(nd.series)}` : ''}
            ${nd.hasScript ? ' · 📝 script' : ''}
          </div>
        `;
        nextCard.style.cursor = 'pointer';
        nextCard.onclick = () => openDayModal(nd.day);
      } else {
        nextCard.innerHTML = `<h4>NEXT D+1</h4><div class="t">ไม่มีคิวค้างในปฏิทิน</div>`;
        nextCard.onclick = null;
      }
    }
  }

  // ───────── Office summary cards ─────────
  function renderOfficeCards(st) {
    const el = $('#officeCards');
    if (!el) return;
    const items = st.calendar?.items || [];
    const reviews = items.filter((i) => i.status === 'ready_for_review');
    const nd = st.calendar?.nextD1 || st.calendar?.nextUnpublished;
    const latestExp = (st.exports || [])[0];
    const latestVer = latestExp?.versions?.[0];
    const cron = st.cronLog || {};
    const sw = st.swarm || {};

    let card1 = '';
    if (reviews.length) {
      const r = reviews[0];
      card1 = `
        <div class="ocard">
          <div class="k">REVIEW GATE · รอเจ้าของยืนยัน (${reviews.length})</div>
          <div class="v">Day ${esc(r.day)} · ${esc(clip(r.title, 58))}</div>
          <div class="s">กำหนดลง ${esc(r.publishDate)} 18:30 BKK · พิมพ์ "ยืนยัน" เพื่อตั้งเวลาลงทันที</div>
          <div class="row">
            <button class="btn primary" type="button" data-copy-confirm>✓ Copy "ยืนยัน"</button>
            <button class="btn" type="button" data-open-day="${esc(r.day)}">ดูรายละเอียด</button>
          </div>
        </div>`;
    } else if (nd) {
      const sm = STATUS_META[nd.status] || { label: nd.status, color: '#2de2e6' };
      card1 = `
        <div class="ocard">
          <div class="k">NEXT D+1 SLOT · ${esc(nd.publishDate)}</div>
          <div class="v">Day ${esc(nd.day)} · ${esc(clip(nd.title, 58))}</div>
          <div class="s"><span class="badge" style="color:${sm.color}">${esc(sm.label)}</span> ${esc(nd.series || '')} ${nd.hasScript ? '· 📝 Script พร้อม' : '· รอเขียนสคริปต์'}</div>
          <div class="row">
            <button class="btn" type="button" data-open-day="${esc(nd.day)}">เปิดดู Day ${esc(nd.day)}</button>
            <button class="btn" type="button" data-switch-tab="calendar">ดูปฏิทิน 31 วัน</button>
          </div>
        </div>`;
    } else {
      card1 = `<div class="ocard"><div class="k">NEXT D+1 SLOT</div><div class="v">ครบทุกวันในปฏิทินแล้ว</div><div class="s">เตรียมวางแผนเดือนถัดไปกับ Strategist</div></div>`;
    }

    const card2 = latestExp && latestVer ? `
      <div class="ocard">
        <div class="k">LATEST EXPORT · ${esc(latestExp.date)} (${esc(latestVer.version)})</div>
        <div class="v">${esc(clip(latestExp.calendarTitle || latestVer.title || latestExp.slug, 58))}</div>
        <div class="s">${latestVer.durationSec ? `${latestVer.durationSec}s · ` : ''}${fmtBytes(latestVer.mp4Bytes)} · ${latestVer.cover ? 'Cover ✓' : 'No cover'} · ${latestVer.caption ? 'Caption ✓' : 'No caption'}</div>
        <div class="row">
          <button class="btn primary" type="button" data-play-exp="${esc(latestExp.folder)}">▶ ดูคลิป &amp; ปก</button>
          ${latestVer.caption ? `<button class="btn" type="button" data-copy-exp="${esc(latestExp.folder)}">📋 Copy Caption</button>` : ''}
        </div>
      </div>` : `
      <div class="ocard">
        <div class="k">LATEST EXPORT</div>
        <div class="v">ยังไม่มีไฟล์ใน Exports/</div>
        <div class="s">เมื่อ Editor เรนเดอร์เสร็จ คลิปและ Publish Kit จะแสดงที่นี่ทันที</div>
      </div>`;

    const cronLine = cron.available
      ? (cron.nextCron ? `รอบถัดไป ${cron.nextCron.label} BKK (อีก ${cron.nextCron.inLabel})` : (cron.latestStatus || 'Cron พร้อมทำงาน'))
      : 'ไม่พบไฟล์ cron sidecar.log';
    const swLine = sw.active
      ? `Swarm: ${(sw.members || []).filter((m) => m.state === 'working').length} working / ${(sw.members || []).length} members`
      : 'Swarm: standby';
    const cronHeading = cron.nextCron
      ? `${cron.nextCron.hours.split(',').map((h) => `${h.padStart(2, '0')}:${String(cron.nextCron.minute).padStart(2, '0')}`).join(' / ')} BKK`
      : (cron.schedule || '19:30 Asia/Bangkok');
    const card3 = `
      <div class="ocard">
        <div class="k">AUTOMATION · CRON &amp; SWARM RADAR</div>
        <div class="v">${esc(cronHeading)}</div>
        <div class="s">${esc(cronLine)}<br>${esc(swLine)}</div>
        <div class="row">
          <button class="btn" type="button" data-switch-tab="memory">ดู Logs &amp; Memory</button>
        </div>
      </div>`;

    el.innerHTML = card1 + card2 + card3;
    const cBtn = $('[data-copy-confirm]', el);
    if (cBtn) cBtn.addEventListener('click', () => copyText('ยืนยัน', 'คัดลอกคำสั่ง "ยืนยัน" แล้ว'));
    $$('[data-open-day]', el).forEach((b) => b.addEventListener('click', () => openDayModal(Number(b.dataset.openDay))));
    $$('[data-switch-tab]', el).forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.switchTab)));
    $$('[data-play-exp]', el).forEach((b) => b.addEventListener('click', () => openExportModal(b.dataset.playExp)));
    $$('[data-copy-exp]', el).forEach((b) => b.addEventListener('click', () => {
      const k = (state?.exports || []).find((x) => x.folder === b.dataset.copyExp);
      const v = k?.versions?.[0];
      if (v?.caption) copyText(v.caption, 'คัดลอก Caption + #Hashtags แล้ว');
    }));
  }

  // ───────── Calendar 31D tab ─────────
  function renderCalendar(st) {
    const cal = st.calendar || {};
    $('#calTitle').textContent = `CALENDAR · ${cal.active?.calendarId || '—'} (${cal.total || 0} DAYS)`;
    const countsEl = $('#calCounts');
    if (countsEl) {
      const order = cal.statusOrder || Object.keys(STATUS_META);
      countsEl.innerHTML = order
        .filter((k) => cal.counts?.[k] > 0)
        .map((k) => {
          const m = STATUS_META[k] || { label: k, color: '#8790a8' };
          return `<span class="sc" style="border-color:${m.color}55;color:${m.color}">${esc(m.label)}<b>${cal.counts[k]}</b></span>`;
        }).join('');
    }
    const grid = $('#calGrid');
    if (!grid) return;
    grid.innerHTML = (cal.items || []).map((it) => {
      const m = STATUS_META[it.status] || { label: it.status, color: '#59617a' };
      const isToday = it.publishDate === cal.today;
      const isTom = it.publishDate === cal.tomorrow;
      const flag = isTom ? '<span class="flag">D+1</span>' : isToday ? '<span class="flag" style="background:var(--cyan)">TODAY</span>' : '';
      return `
        <div class="cal-cell ${isToday ? 'today' : ''} ${isTom ? 'tomorrow' : ''}" style="--sc:${m.color}" data-day="${esc(it.day)}">
          ${flag}
          <div class="d"><b>D${esc(it.day)}</b><span>${esc(it.publishDate.slice(5))}</span></div>
          <div class="ti">${esc(it.title)}</div>
          <div class="ft">
            ${it.series ? `<span class="ser">${esc(it.series)}</span>` : ''}
            <span class="badge" style="color:${m.color}">${esc(m.label)}</span>
            ${it.hasScript ? '<span title="มีสคริปต์แล้ว">📝</span>' : ''}
            ${it.youtubeVideoId ? '<span title="YouTube uploaded">▶</span>' : ''}
          </div>
        </div>
      `;
    }).join('');
    $$('.cal-cell', grid).forEach((cell) => {
      cell.addEventListener('click', () => openDayModal(Number(cell.dataset.day)));
    });
  }

  // ───────── Exports & Player tab ─────────
  function renderExports(st) {
    const kits = st.exports || [];
    $('#expCount').textContent = `${kits.length} PUBLISH KITS`;
    const grid = $('#expGrid');
    if (!grid) return;
    if (!kits.length) {
      grid.innerHTML = `<div class="card">ยังไม่มีโฟลเดอร์ใน <code>Exports/</code></div>`;
      return;
    }
    grid.innerHTML = kits.map((k) => {
      const v = k.versions[0] || {};
      const stMeta = k.calendarStatus ? (STATUS_META[k.calendarStatus] || { label: k.calendarStatus, color: '#8790a8' }) : null;
      const title = k.calendarTitle || v.title || k.slug;
      const cover = v.coverUrl
        ? `<img src="${esc(v.coverUrl)}" alt="${esc(title)}" loading="lazy">`
        : `<div style="width:100%;height:100%;display:grid;place-items:center;color:var(--mut);font-family:var(--mono);font-size:11px">NO COVER</div>`;
      return `
        <div class="exp-card" data-folder="${esc(k.folder)}">
          <div class="exp-cover">
            ${cover}
            <div class="ver">
              <span>${esc(k.latest)}</span>
              ${k.versions.length > 1 ? `<span>${k.versions.length} vers</span>` : ''}
              ${k.day != null ? `<span>D${esc(k.day)}</span>` : ''}
            </div>
            ${v.mp4Url ? `<div class="play" title="เล่นวิดีโอ">▶</div>` : ''}
          </div>
          <div class="exp-meta">
            <div class="ti">${esc(title)}</div>
            <div class="mm">
              <span>${esc(k.date)}</span>
              ${v.durationSec ? `<span>${esc(v.durationSec)}s</span>` : ''}
              <span>${fmtBytes(v.mp4Bytes)}</span>
              ${stMeta ? `<span class="badge" style="color:${stMeta.color}">${esc(stMeta.label)}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');
    $$('.exp-card', grid).forEach((card) => {
      card.addEventListener('click', () => openExportModal(card.dataset.folder));
    });
  }

  // ───────── Memory & Logs tab ─────────
  function renderMemory(st) {
    $('#fbCount').textContent = `${st.feedbackTotal ?? 0} ENTRIES`;
    const fbList = $('#fbList');
    if (fbList) {
      const logs = st.feedbackLog || [];
      fbList.innerHTML = logs.length ? logs.map((f) => {
        const col = f.decision === 'approved' ? '#39ff88' : f.decision === 'revision' ? '#ff2e63' : '#2de2e6';
        return `
          <div class="fb" style="--c:${col}">
            <div class="h">
              <span>${esc(f.date || f.timestamp || '—')}</span>
              ${f.type ? `<span class="badge" style="color:${col}">${esc(f.type)}</span>` : ''}
              ${f.decision ? `<span class="badge" style="color:${col}">${esc(f.decision)}</span>` : ''}
              ${f.target ? `<span>${esc(f.target)}</span>` : ''}
            </div>
            ${f.feedback ? `<div class="f">${esc(f.feedback)}</div>` : ''}
            ${f.permanentRule ? `<div class="p">★ ${esc(f.permanentRule)}</div>` : ''}
          </div>
        `;
      }).join('') : `<div class="muted">ยังไม่มีบันทึกใน feedback-log.jsonl</div>`;
    }

    const prefList = $('#prefList');
    if (prefList) {
      const learned = st.preferences?.learned || [];
      const identity = st.preferences?.identity || [];
      prefList.innerHTML = [
        ...learned.map((x) => `<div class="pref"><b style="color:var(--gold)">★</b> ${esc(x)}</div>`),
        ...identity.slice(0, 5).map((x) => `<div class="pref"><b style="color:var(--cyan)">·</b> ${esc(x)}</div>`),
      ].join('') || `<div class="muted">ไม่พบข้อมูล creator-preferences.md</div>`;
    }

    const cronBox = $('#cronBox');
    if (cronBox) {
      const c = st.cronLog || {};
      if (!c.available) {
        cronBox.innerHTML = `<div class="muted">ไม่พบ sidecar.log (${esc(c.file || '')})</div>`;
      } else {
        cronBox.innerHTML = `
          <div class="kv">
            <span>SCHEDULE</span><div>${esc(c.schedule || '—')}</div>
            <span>NEXT BKK</span><div>${esc(c.nextCron ? `${c.nextCron.label} (in ${c.nextCron.inLabel})` : fmtBkkShort(c.nextRunUtc))}</div>
            <span>LAST TRIGGER</span><div>${esc(fmtBkkShort(c.lastTrigger))}</div>
            <span>LAST DONE</span><div>${esc(fmtBkkShort(c.lastCompleted))}</div>
          </div>
          <div class="log">${esc((c.lines || []).join('\n'))}</div>
        `;
      }
    }

    const swarmBox = $('#swarmBox');
    if (swarmBox) {
      const sw = st.swarm || {};
      if (!sw.members?.length && !sw.board?.length) {
        swarmBox.innerHTML = `<div class="muted">ไม่มี active swarm ในขณะนี้</div>`;
      } else {
        const rosterHtml = (sw.members || []).map((m) =>
          `<span class="badge st-${esc(m.state)}" title="${esc(m.model || '')}">${esc(m.name)} · ${esc(m.state)}</span>`
        ).join('');
        const postsHtml = (sw.board || []).slice(0, 8).map((p) =>
          `<div class="post"><b>#${esc(p.seq)} ${esc(p.agent)}</b><em>${esc(p.time || '')}</em><div>${esc(p.text)}</div></div>`
        ).join('');
        swarmBox.innerHTML = `
          ${sw.title ? `<div style="font-weight:700;margin-bottom:6px">${esc(sw.title)}</div>` : ''}
          <div class="roster">${rosterHtml}</div>
          <div>${postsHtml}</div>
        `;
      }
    }
  }

  // ───────── Dock chips & Live Ticker ─────────
  function initDockChips() {
    const el = $('#chips');
    if (!el) return;
    el.innerHTML = QUICK_COMMANDS.map((c, i) =>
      `<button class="chip" type="button" data-qidx="${i}"><i>${esc(c.tag)}</i>${esc(c.label)}</button>`
    ).join('');
    $$('.chip', el).forEach((b) => {
      b.addEventListener('click', () => {
        const item = QUICK_COMMANDS[Number(b.dataset.qidx)];
        if (item) copyText(item.cmd, `คัดลอก "${item.label}" แล้ว — วางในแชท Antigravity ได้เลย`);
      });
    });
  }

  function renderTicker(st) {
    const el = $('#ticker');
    if (!el) return;
    const cal = st.calendar || {};
    const parts = [];
    parts.push(`<b>CALENDAR</b> ${cal.publishedCount ?? 0}/${cal.total || 31} published (${cal.active?.calendarId || '—'})`);
    const nd = cal.nextD1 || cal.nextUnpublished;
    if (nd) parts.push(`<b>NEXT D+1</b> Day ${nd.day} (${nd.publishDate}) · ${clip(nd.title, 64)} [${nd.status}]`);
    if (st.cronLog?.available && st.cronLog.nextCron) {
      parts.push(`<b>CRON</b> Auto-Edit ${st.cronLog.nextCron.label} BKK`);
    }
    const fb = (st.feedbackLog || [])[0];
    if (fb?.permanentRule) parts.push(`<b>RULE</b> ${clip(fb.permanentRule, 80)}`);
    const post = (st.swarm?.board || [])[0];
    if (post) parts.push(`<b>SWARM #${post.seq}</b> ${post.agent}: ${clip(post.text, 80)}`);
    const sig = parts.join('|');
    if (sig === lastTickerSig) return;
    lastTickerSig = sig;
    const html = parts.map((p) => `<span>${p}</span>`).join('');
    el.innerHTML = html + html; // duplicated for seamless -50% marquee
  }

  // ───────── Modals: Agent Inspector / Day Detail / Export Player / Quota Shift ─────────
  function openAgentModal(id) {
    const a = (state?.agents || []).find((x) => x.id === id);
    if (!a) return;
    openModal(`
      <div class="panel-title">AGENT INSPECTOR</div>
      <div class="inspector">
        <canvas width="120" height="120" id="inspCanvas"></canvas>
        <div>
          <h3>${esc(a.name)} <span class="badge st-${esc(a.state)}">${esc(a.state)}</span></h3>
          <div class="muted" style="margin-bottom:8px">${esc(a.role)} · station: <code>${esc(a.station)}</code></div>
          <div class="kv">
            <span>CURRENT TASK</span><div>${esc(a.currentTask)}</div>
            <span>LAST ACTIVE</span><div>${esc(fmtBkkShort(a.lastActive))}</div>
            ${a.swarm ? `<span>SWARM MODEL</span><div>${esc(a.swarm.model || '—')} (${esc(a.swarm.state)})</div>` : ''}
          </div>
          <div class="btns">
            <button class="btn" type="button" id="inspCopy">📋 Copy สถานะ</button>
          </div>
        </div>
      </div>
    `);
    drawPortrait($('#inspCanvas'), a.id);
    const cp = $('#inspCopy');
    if (cp) cp.addEventListener('click', () => copyText(`${a.name} [${a.state}]: ${a.currentTask}`, 'คัดลอกสถานะ Agent แล้ว'));
  }

  function openDayModal(dayNum) {
    const it = (state?.calendar?.items || []).find((x) => x.day === dayNum);
    if (!it) return;
    const m = STATUS_META[it.status] || { label: it.status, color: '#8790a8', th: it.status };
    const kit = (state?.exports || []).find((k) => k.folder === it.folderName);
    openModal(`
      <div class="panel-title">DAY ${esc(it.day)} · ${esc(it.publishDate)}</div>
      <h3>${esc(it.title)}</h3>
      <div class="btns" style="margin-bottom:10px">
        <span class="badge" style="color:${m.color}">${esc(m.label)} · ${esc(m.th)}</span>
        ${it.series ? `<span class="ser">${esc(it.series)}</span>` : ''}
        ${it.style ? `<span class="ser">${esc(it.style)}</span>` : ''}
        ${it.hasScript ? `<span class="ser" style="color:var(--green)">📝 script.md</span>` : ''}
      </div>
      <div class="kv">
        <span>PUBLISH AT</span><div>${esc(it.publishAt || it.publishDate + ' 18:30 BKK')}</div>
        <span>FOLDER</span><div><code>${esc(it.folderName || '—')}</code></div>
        ${it.hook ? `<span>HOOK</span><div>${esc(it.hook)}</div>` : ''}
        ${it.threeActSummary ? `<span>3-ACT ARC</span><div>${esc(it.threeActSummary)}</div>` : ''}
        ${it.youtubeVideoId ? `<span>YOUTUBE ID</span><div><code>${esc(it.youtubeVideoId)}</code></div>` : ''}
        ${it.notes ? `<span>NOTES</span><div>${esc(it.notes)}</div>` : ''}
      </div>
      <div class="btns">
        ${kit ? `<button class="btn primary" type="button" id="dayOpenExp">▶ เปิด Video Player &amp; Publish Kit</button>` : ''}
        <button class="btn" type="button" id="dayCopyCmd">📋 Copy คำสั่งทำคลิป Day ${esc(it.day)}</button>
      </div>
    `);
    const expBtn = $('#dayOpenExp');
    if (expBtn && kit) expBtn.addEventListener('click', () => openExportModal(kit.folder));
    const cmdBtn = $('#dayCopyCmd');
    if (cmdBtn) cmdBtn.addEventListener('click', () => copyText(`เริ่มผลิตคลิป Day ${it.day} (${it.publishDate}) — ${it.title}`, 'คัดลอกคำสั่งแล้ว'));
  }

  function openExportModal(folder, verNum = null) {
    const kit = (state?.exports || []).find((k) => k.folder === folder);
    if (!kit || !kit.versions.length) return;
    const v = (verNum != null ? kit.versions.find((x) => x.n === verNum) : null) || kit.versions[0];
    const title = v.title || kit.calendarTitle || kit.slug;

    const verBtns = kit.versions.length > 1
      ? kit.versions.map((x) => `<button class="btn ${x.n === v.n ? 'primary' : ''}" type="button" data-ver="${x.n}">${esc(x.version)}</button>`).join('')
      : `<span class="badge" style="color:var(--cyan)">${esc(v.version)}</span>`;

    openModal(`
      <div class="panel-title">PUBLISH KIT · ${esc(kit.folder)}</div>
      <h3>${esc(title)}</h3>
      <div class="btns">${verBtns}</div>
      <div class="player">
        <div>
          ${v.mp4Url
            ? `<video controls playsinline preload="metadata" ${v.coverUrl ? `poster="${esc(v.coverUrl)}"` : ''} src="${esc(v.mp4Url)}"></video>`
            : (v.coverUrl ? `<img src="${esc(v.coverUrl)}" style="width:100%;border:1px solid var(--line2)">` : '<div class="card">ไม่พบไฟล์ MP4</div>')}
          <div class="btns">
            ${v.coverUrl ? `<a class="btn" href="${esc(v.coverUrl)}" target="_blank" rel="noopener" style="text-decoration:none">🖼️ เปิดปก Cover เต็มจอ</a>` : ''}
            ${v.mp4Url ? `<a class="btn" href="${esc(v.mp4Url)}" target="_blank" rel="noopener" style="text-decoration:none">⬇️ เปิด MP4</a>` : ''}
          </div>
        </div>
        <div>
          <div class="kv">
            <span>DATE</span><div>${esc(kit.date)} ${kit.day != null ? `(Day ${kit.day})` : ''}</div>
            <span>FILE</span><div>${esc(v.mp4 || '—')} · ${fmtBytes(v.mp4Bytes)}${v.durationSec ? ` · ${v.durationSec}s` : ''}</div>
            <span>RENDERED</span><div>${esc(fmtBkkShort(v.renderedAt))}</div>
            ${kit.youtubeVideoId ? `<span>YOUTUBE</span><div><code>${esc(kit.youtubeVideoId)}</code></div>` : ''}
          </div>
          ${v.title ? `
            <div class="panel-title" style="margin-top:8px">YOUTUBE SHORTS TITLE</div>
            <div class="caption" style="max-height:70px">${esc(v.title)}</div>
            <div class="btns"><button class="btn" type="button" id="cpTitle">📋 Copy Title</button></div>
          ` : ''}
          <div class="panel-title" style="margin-top:8px">CAPTION &amp; HASHTAGS</div>
          <div class="caption">${esc(v.caption || 'ไม่พบไฟล์ -caption.md')}</div>
          <div class="btns">
            ${v.caption ? `<button class="btn primary" type="button" id="cpCaption">📋 Copy Caption + #Hashtags</button>` : ''}
            ${v.pinnedComment ? `<button class="btn" type="button" id="cpPin">💬 Copy Pinned Comment</button>` : ''}
          </div>
          ${v.pinnedComment ? `<div class="note"><b>Pinned Comment:</b> ${esc(v.pinnedComment)}</div>` : ''}
        </div>
      </div>
    `);

    $$('[data-ver]', $('#modalCard')).forEach((b) => {
      b.addEventListener('click', () => openExportModal(folder, Number(b.dataset.ver)));
    });
    const cpT = $('#cpTitle');
    if (cpT) cpT.addEventListener('click', () => copyText(v.title, 'คัดลอก YouTube Title แล้ว'));
    const cpC = $('#cpCaption');
    if (cpC) cpC.addEventListener('click', () => copyText(v.caption, 'คัดลอก Caption + #Hashtags แล้ว'));
    const cpP = $('#cpPin');
    if (cpP) cpP.addEventListener('click', () => copyText(v.pinnedComment, 'คัดลอก Pinned Comment แล้ว'));
  }

  function openShiftModal() {
    const cal = state?.calendar || {};
    const defDate = cal.nextUnpublished?.publishDate || cal.tomorrow || cal.today || bkkNowParts(Date.now()).date;
    const supported = state?.capabilities?.shiftSchedule !== false;
    openModal(`
      <div class="panel-title">QUOTA-SAFE PLAN DEFERRAL · +1 DAY SHIFT</div>
      <h3>⏭️ เลื่อนแผนคลิปที่ยังไม่ลงออกไป +N วัน</h3>
      <div class="note">
        กฎ Ackermann Studio: คลิปที่สถานะ <b>published</b> จะ<b>ไม่ถูกแตะต้อง</b> ระบบจะเลื่อนเฉพาะสล็อตที่ยังไม่เผยแพร่ตั้งแต่วันที่กำหนดออกไป +N วัน พร้อมรีเนมโฟลเดอร์ Briefs และอัปเดตปฏิทินให้อัตโนมัติ
      </div>
      ${!supported ? `<div class="note" style="border-left-color:var(--crimson)">⚠ <code>scripts/studio-queue.mjs</code> ยังไม่พบคำสั่ง <code>shift-schedule</code></div>` : ''}
      <div class="row2">
        <div class="field">
          <label for="shDate">START FROM DATE (YYYY-MM-DD)</label>
          <input id="shDate" type="date" value="${esc(defDate)}">
        </div>
        <div class="field">
          <label for="shDays">SHIFT DAYS (1–14)</label>
          <input id="shDays" type="number" min="1" max="14" value="1">
        </div>
      </div>
      <div class="field">
        <label for="shReason">REASON</label>
        <input id="shReason" type="text" value="AI quota limit reached" maxlength="160">
      </div>
      <div class="btns">
        <button class="btn" type="button" id="shDry">🔍 ทดสอบก่อน (Dry Run)</button>
        <button class="btn danger" type="button" id="shRun">⏭️ ยืนยันเลื่อนแผนจริง</button>
      </div>
      <div class="result" id="shOut" hidden></div>
    `);

    const runShift = async (dryRun) => {
      const fromDate = $('#shDate').value.trim();
      const days = Number($('#shDays').value);
      const reason = $('#shReason').value.trim() || 'AI quota limit reached';
      const out = $('#shOut');
      const bDry = $('#shDry');
      const bRun = $('#shRun');
      if (!dryRun && !window.confirm(`ยืนยันเลื่อนแผนที่ยังไม่ลงตั้งแต่ ${fromDate} ออกไป +${days} วัน?`)) return;
      bDry.disabled = bRun.disabled = true;
      out.hidden = false;
      out.textContent = dryRun ? '⏳ Running dry-run…' : '⏳ Executing shift-schedule…';
      try {
        const headers = { 'Content-Type': 'application/json', 'X-Ackermann-Office': '1' };
        const tok = getSidecarToken();
        if (tok) headers['X-Sidecar-Token'] = tok;
        const resp = await fetch('/api/shift-schedule', {
          method: 'POST',
          headers,
          body: JSON.stringify({ fromDate, days, reason, dryRun }),
        });
        const data = await resp.json().catch(() => ({ ok: false, error: `HTTP ${resp.status}` }));
        out.textContent = JSON.stringify(data, null, 2);
        if (data.ok) {
          showToast(dryRun ? '✓ Dry Run สำเร็จ (ยังไม่แก้ไฟล์จริง)' : `✓ เลื่อนแผน +${days} วันเรียบร้อย!`);
          if (!dryRun) fetchStateOnce();
        } else {
          showToast(`⚠ ${data.error || 'คำสั่งไม่สำเร็จ'}`);
        }
      } catch (e) {
        out.textContent = `Error: ${e.message}`;
        showToast('⚠ เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
      } finally {
        bDry.disabled = bRun.disabled = false;
      }
    };

    $('#shDry').addEventListener('click', () => runShift(true));
    $('#shRun').addEventListener('click', () => runShift(false));
  }

  // ───────── Tabs & State application ─────────
  function switchTab(name) {
    activeTab = name;
    $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${name}`));
    if (name === 'office') resizeStage();
  }

  function applyState(next) {
    if (!next || !next.ok) return;
    state = next;
    if (typeof next.serverTimeMs === 'number') {
      clockOffsetMs = next.serverTimeMs - Date.now();
    }
    tickClocks();
    renderTopbar(next);
    renderParty(next);
    renderOfficeCards(next);
    renderCalendar(next);
    renderExports(next);
    renderMemory(next);
    renderTicker(next);
    if (window.PixelScene) window.PixelScene.update(next);
  }

  // ───────── Live SSE + fallback polling ─────────
  let pollTimer = null;
  function setLiveStatus(mode, text) {
    const el = $('#live');
    const txt = $('#liveText');
    if (el) { el.classList.toggle('on', mode === 'on'); el.classList.toggle('off', mode === 'off'); }
    if (txt) txt.textContent = text;
  }

  async function fetchStateOnce() {
    try {
      const r = await fetch('/api/state', { cache: 'no-store' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      applyState(d);
    } catch { /* retry on next tick */ }
  }

  function startFallbackPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(fetchStateOnce, 4000);
  }
  function stopFallbackPolling() {
    if (!pollTimer) return;
    clearInterval(pollTimer);
    pollTimer = null;
  }

  function connectSSE() {
    if (typeof EventSource === 'undefined') {
      setLiveStatus('on', 'POLLING');
      startFallbackPolling();
      return;
    }
    const es = new EventSource('/api/events');
    es.addEventListener('state', (e) => {
      setLiveStatus('on', 'LIVE');
      stopFallbackPolling();
      try { applyState(JSON.parse(e.data)); } catch { /* ignore malformed */ }
    });
    es.onopen = () => {
      setLiveStatus('on', 'LIVE');
      stopFallbackPolling();
    };
    es.onerror = () => {
      setLiveStatus('off', 'RECONNECTING');
      startFallbackPolling();
    };
  }

  // ───────── Boot ─────────
  function boot() {
    // Tabs
    $$('.tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    // Quota shift button
    const btnShift = $('#btnShift');
    if (btnShift) btnShift.addEventListener('click', openShiftModal);
    // Modal close handlers
    const modal = $('#modal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) closeModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
    });

    initDockChips();
    resizeStage();
    window.addEventListener('resize', resizeStage);

    const cv = $('#scene');
    if (cv && window.PixelScene) {
      window.PixelScene.init(cv, {
        onClickAgent: (id) => focusAndInspect(id),
        onFrame: (pos) => updateBubbles(pos),
      });
    }

    tickClocks();
    setInterval(tickClocks, 1000);
    fetchStateOnce();
    connectSSE();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
