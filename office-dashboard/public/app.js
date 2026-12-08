/* Ackermann GARAGE — 3D Studio Monitor Controller
 * Live SSE (/api/events) + /api/state fallback wired to Three.js GarageScene3D,
 * slim glassmorphism left rail, Calendar 31D, Exports & Inline MP4 Player,
 * Memory & Telemetry, Quick Copy popover, and +1 Day Quota Shift modal.
 */
import './scene3d.js';

(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const STATUS_META = {
    published:         { label: 'Published',  color: '#fbbf24', th: 'ลงแล้ว' },
    scheduled:         { label: 'Scheduled',  color: '#f59e0b', th: 'ตั้งเวลาแล้ว' },
    ready_for_review:  { label: 'Review',     color: '#f59e0b', th: 'รอเจ้าของตรวจ' },
    producing:         { label: 'Producing',  color: '#10b981', th: 'กำลังตัดต่อ' },
    approved:          { label: 'Approved',   color: '#10b981', th: 'อนุมัติแล้ว' },
    scripted:          { label: 'Scripted',   color: '#a78bfa', th: 'มีสคริปต์แล้ว' },
    calendar_approved: { label: 'Cal OK',     color: '#64748b', th: 'อนุมัติปฏิทิน' },
    planned:           { label: 'Planned',    color: '#475569', th: 'วางแผนไว้' },
    blocked:           { label: 'Blocked',    color: '#f43f5e', th: 'ติดขัด' },
    skipped:           { label: 'Skipped',    color: '#64748b', th: 'ข้าม' },
  };

  const AGENT_STATE_COLOR = {
    working:   '#10b981',
    rendering: '#10b981',
    review:    '#f59e0b',
    waiting:   '#38bdf8',
    idle:      '#64748b',
    killed:    '#475569',
  };

  const AGENT_MONOGRAM = {
    acker:      { text: 'AK', accent: '#fbbf24' },
    strategist: { text: 'AP', accent: '#14b8a6' },
    editor:     { text: 'NT', accent: '#f43f5e' },
    monitor:    { text: 'RD', accent: '#38bdf8' },
  };

  const QUICK_COMMANDS = [
    { tag: 'PUBLISH', label: 'ยืนยันลงคลิป', cmd: 'ยืนยัน' },
    { tag: 'QUEUE',   label: 'เช็กคิววันนี้', cmd: 'สรุปสถานะคิววันนี้และพรุ่งนี้ให้หน่อย' },
    { tag: 'SCRIPT',  label: 'ขอดูสคริปต์ D+1', cmd: 'ขอดูสคริปต์ของคลิปพรุ่งนี้หน่อย' },
    { tag: 'EDIT',    label: 'เริ่มตัด D+1 เลย', cmd: 'เริ่มผลิตและเรนเดอร์คลิปของวันพรุ่งนี้ได้เลย' },
    { tag: 'QUOTA',   label: 'เลื่อนแผน +1 วัน', cmd: 'โควต้าเต็ม ขอเลื่อนแผนที่ยังไม่ลงทั้งหมดออกไป +1 วัน' },
    { tag: 'REPORT',  label: 'สรุปยอดเดือนนี้', cmd: 'สรุปความคืบหน้าปฏิทินเดือนนี้และคลิปที่เผยแพร่แล้ว' },
  ];

  // ───────── helpers ─────────
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
      hm: `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`,
      hms: `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`,
    };
  }
  function countdownShort(hh, mm, nowMs) {
    const { date } = bkkNowParts(nowMs);
    let target = Date.parse(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+07:00`);
    if (target <= nowMs) target += 86400000;
    const s = Math.max(0, Math.round((target - nowMs) / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}m`;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  async function copyText(text, label = 'คัดลอกแล้ว') {
    const str = String(text ?? '');
    if (!str) return;
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(str);
      else throw new Error('fallback');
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

  // ───────── state ─────────
  let state = null;
  let clockOffsetMs = 0;
  let focusedAgent = null;
  let calFilter = 'all';
  let trackFilter = 'all';
  let selectedMonth = '2026-12';
  let expProjectFilter = 'all';
  const podTagEls = new Map();

  const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function formatThaiMonth(ym) {
    const [y, m] = String(ym || '2026-12').split('-').map(Number);
    if (!y || !m) return ym;
    return `${THAI_MONTHS[m - 1] || m} ${y}`;
  }

  // ───────── modal ─────────
  function openModal(html) {
    const modal = $('#modal');
    const card = $('#modalCard');
    if (!modal || !card) return;
    card.innerHTML = `<button class="modal-x" type="button" data-close aria-label="Close">✕</button>${html}`;
    modal.hidden = false;
  }
  let liveRaf = null;
  function stopLiveLoop() {
    if (liveRaf != null) { cancelAnimationFrame(liveRaf); liveRaf = null; }
  }
  function closeModal() {
    stopLiveLoop();
    const modal = $('#modal');
    const card = $('#modalCard');
    if (!modal) return;
    const vid = card && card.querySelector('video');
    if (vid) { try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch { /* */ } }
    modal.hidden = true;
    if (card) card.innerHTML = '';
  }

  // ───────── 3D floating character labels (Name · Status + 1 crisp task line, non-overlapping) ─────────
  function updatePodLabels(projected) {
    const wrap = $('#podLabels');
    if (!wrap || !state) return;
    const byId = Object.fromEntries((state.agents || []).map((a) => [a.id, a]));
    const visible = new Set();

    // Anti-overlap stagger in 2D screen space
    const sorted = [...projected].sort((a, b) => a.x - b.x);
    const placed = [];
    for (const p of sorted) {
      let lx = Math.max(275, Math.min(wrap.clientWidth - 115, p.x));
      let ly = Math.max(58, Math.min(wrap.clientHeight - 28, p.y));
      for (const prev of placed) {
        if (Math.abs(lx - prev.x) < 195 && Math.abs(ly - prev.y) < 48) {
          ly = Math.max(58, prev.y - 50);
        }
      }
      placed.push({ id: p.id, x: lx, y: ly, activity: p.activity });
    }

    for (const p of placed) {
      const a = byId[p.id];
      if (!a) continue;
      visible.add(p.id);
      let el = podTagEls.get(p.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'pod-tag';
        el.innerHTML = `<div class="p-top"><i class="p-dot"></i><span class="p-name"></span><span class="p-st"></span></div><div class="p-task"></div>`;
        el.addEventListener('click', () => selectAgent(p.id, true));
        wrap.appendChild(el);
        podTagEls.set(p.id, el);
      }
      const col = AGENT_STATE_COLOR[a.state] || '#64748b';
      el.style.setProperty('--pc', col);
      el.style.left = `${p.x.toFixed(1)}px`;
      el.style.top = `${p.y.toFixed(1)}px`;
      el.style.display = 'inline-flex';
      const nm = el.querySelector('.p-name');
      const st = el.querySelector('.p-st');
      const tk = el.querySelector('.p-task');
      if (nm.textContent !== a.name) nm.textContent = a.name;
      const stTxt = String(a.state || 'idle');
      if (st.textContent !== stTxt) st.textContent = stTxt;
      const line = p.activity || a.currentTask || '';
      if (tk.textContent !== line) tk.textContent = line;
    }
    for (const [id, el] of podTagEls.entries()) {
      if (!visible.has(id)) el.style.display = 'none';
    }
  }

  function selectAgent(id, openInspector = false) {
    focusedAgent = id;
    if (window.GarageScene3D) window.GarageScene3D.focus(id);
    $$('.agent-row').forEach((b) => b.classList.toggle('focus', b.dataset.agent === id));
    if (openInspector) openAgentModal(id);
  }

  // ───────── clocks & topbar ─────────
  function tickClocks() {
    const now = Date.now() + clockOffsetMs;
    const bkk = bkkNowParts(now);
    const clk = $('#clock');
    const cde = $('#cdEdit');
    const cdp = $('#cdPub');
    if (clk) clk.textContent = bkk.hm;
    if (cde) cde.textContent = countdownShort(19, 30, now);
    if (cdp) cdp.textContent = countdownShort(18, 30, now);
  }

  function renderTopbar(st) {
    const cal = st.calendar || {};
    $('#pubCount').textContent = `${cal.publishedCount ?? 0}/${cal.total || 31}`;
    $('#calId').textContent = cal.active?.calendarId || '—';

    const sw = st.swarm || {};
    const badge = $('#swarmBadge');
    if (badge) {
      const working = (sw.members || []).filter((m) => m.state === 'working').length;
      if (sw.active && working > 0) badge.textContent = `${working} ACTIVE`;
      else if (st.cronLog?.available && st.cronLog.nextCron) badge.textContent = `CRON ${st.cronLog.nextCron.label}`;
      else badge.textContent = 'STANDBY';
    }

    const bp = $('#bridgePill');
    const bt = $('#bridgeText');
    if (bp && bt) {
      const live = Boolean(st.bridgeConnected);
      bp.classList.toggle('live', live);
      bt.textContent = live ? 'AI Bridge' : 'Local';
      bp.title = live
        ? 'AI Bridge Connected — ส่งคำสั่งตรงเข้า Antigravity อัตโนมัติ'
        : 'Local Mode — สั่งคิวในเครื่องได้ทันที หรือเปิดใน Antigravity Sidecar เพื่อยิงเข้า AI โดยตรง';
    }
  }

  // ───────── slim floating left rail ─────────
  function renderRail(st) {
    const list = $('#partyList');
    if (list) {
      list.innerHTML = (st.agents || []).map((a) => {
        const mg = AGENT_MONOGRAM[a.id] || { text: 'AG', accent: '#64748b' };
        const stCol = AGENT_STATE_COLOR[a.state] || '#64748b';
        return `
          <button class="agent-row ${focusedAgent === a.id ? 'focus' : ''}" type="button" data-agent="${esc(a.id)}">
            <div class="av" style="--ac:${mg.accent}">${esc(mg.text)}</div>
            <div style="min-width:0">
              <div class="top">
                <span class="nm">${esc(a.name)}</span>
                <span class="st-pill" style="--c:${stCol}">${esc(a.state)}</span>
              </div>
              <div class="tk">${esc(a.currentTask)}</div>
            </div>
          </button>
        `;
      }).join('');
      $$('.agent-row', list).forEach((btn) => {
        btn.addEventListener('click', () => selectAgent(btn.dataset.agent, true));
      });
    }

    const nextCard = $('#nextCard');
    const nd = st.calendar?.nextD1 || st.calendar?.nextUnpublished;
    if (nextCard) {
      if (nd) {
        const sm = STATUS_META[nd.status] || { label: nd.status, color: '#94a3b8' };
        nextCard.innerHTML = `
          <div class="next-k">NEXT UP · ${esc(nd.publishDate)}</div>
          <div class="next-t">Day ${esc(nd.day)} · ${esc(nd.title)}</div>
          <div class="next-m">
            <span class="st-pill" style="--c:${sm.color}">${esc(sm.label)}</span>
            ${nd.series ? `<span>${esc(nd.series)}</span>` : ''}
          </div>
        `;
        nextCard.onclick = () => openDayModal(nd.day);
      } else {
        nextCard.innerHTML = `<div class="next-k">NEXT UP</div><div class="next-t">ครบทุกสล็อตแล้ว</div>`;
        nextCard.onclick = null;
      }
    }
  }

  // ───────── True Sun–Sat Monthly Calendar (Dual-Track: 12:00 100D + 18:30 Short) ─────────
  function renderCalendar(st) {
    const cal = st.calendar || {};
    const s100 = cal.series100Drivers || { available: false, total: 0, items: [] };
    const mainItems = cal.items || [];
    const dualItems = cal.dualItems || mainItems;

    // Collect available YYYY-MM months (always include 2026-12..2027-03 when present)
    const monthCounts = new Map();
    for (const it of dualItems) {
      const ym = String(it.publishDate || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) monthCounts.set(ym, (monthCounts.get(ym) || 0) + 1);
    }
    const months = [...monthCounts.keys()].sort();
    if (months.length && !monthCounts.has(selectedMonth)) {
      selectedMonth = months.includes('2026-12') ? '2026-12' : months[0];
    }

    const monthItemsAll = dualItems.filter((it) => String(it.publishDate || '').startsWith(selectedMonth));
    const monthMain = mainItems.filter((it) => String(it.publishDate || '').startsWith(selectedMonth));
    const month100d = (s100.items || []).filter((it) => String(it.publishDate || '').startsWith(selectedMonth));
    const pool = trackFilter === 'main' ? monthMain : trackFilter === '100drivers' ? month100d : monthItemsAll;

    $('#calTitle').textContent = `ปฏิทิน ${formatThaiMonth(selectedMonth)}`;
    const subEl = $('#calSub');
    if (subEl) {
      subEl.textContent = s100.available
        ? `Sun–Sat Monthly Grid · Main 18:30 (${monthMain.length}) + 100 Days 12:00 (${month100d.length})`
        : `Sun–Sat Monthly Grid · ${monthMain.length} คลิปในเดือนนี้`;
    }

    // Month switcher bar
    const monthsEl = $('#calMonths');
    if (monthsEl) {
      monthsEl.innerHTML = months.map((ym) =>
        `<button class="m-chip ${selectedMonth === ym ? 'active' : ''}" type="button" data-month="${esc(ym)}">${esc(formatThaiMonth(ym))}<b>${monthCounts.get(ym)}</b></button>`
      ).join('');
      $$('[data-month]', monthsEl).forEach((b) => {
        b.addEventListener('click', () => { selectedMonth = b.dataset.month; calFilter = 'all'; renderCalendar(state); });
      });
    }

    const filtersEl = $('#calFilters');
    if (filtersEl) {
      const trackChips = [
        `<button class="f-chip track-chip ${trackFilter === 'all' ? 'active' : ''}" type="button" data-track="all">ALL<b>${monthItemsAll.length}</b></button>`,
        `<button class="f-chip track-chip ${trackFilter === 'main' ? 'active' : ''}" type="button" data-track="main">MAIN 18:30<b>${monthMain.length}</b></button>`,
        `<button class="f-chip track-chip track-100d ${trackFilter === '100drivers' ? 'active' : ''}" type="button" data-track="100drivers">100 DRIVERS 12:00<b>${month100d.length}</b></button>`,
      ];
      const poolCounts = {};
      for (const it of pool) poolCounts[it.status] = (poolCounts[it.status] || 0) + 1;
      const order = cal.statusOrder || Object.keys(STATUS_META);
      const statusChips = [`<button class="f-chip ${calFilter === 'all' ? 'active' : ''}" type="button" data-filter="all">All Status<b>${pool.length}</b></button>`];
      for (const k of order) {
        if (!poolCounts[k]) continue;
        const m = STATUS_META[k] || { label: k, color: '#94a3b8' };
        statusChips.push(`<button class="f-chip ${calFilter === k ? 'active' : ''}" type="button" data-filter="${esc(k)}" style="border-color:${calFilter === k ? m.color : ''}">${esc(m.label)}<b>${poolCounts[k]}</b></button>`);
      }
      filtersEl.innerHTML = `<div class="track-group">${trackChips.join('')}</div><div class="status-group">${statusChips.join('')}</div>`;
      $$('[data-track]', filtersEl).forEach((b) => {
        b.addEventListener('click', () => { trackFilter = b.dataset.track; calFilter = 'all'; renderCalendar(state); });
      });
      $$('[data-filter]', filtersEl).forEach((b) => {
        b.addEventListener('click', () => { calFilter = b.dataset.filter; renderCalendar(state); });
      });
    }

    const grid = $('#calGrid');
    if (!grid) return;

    const filtered = calFilter === 'all' ? pool : pool.filter((i) => i.status === calFilter);
    const byDate = new Map();
    for (const it of filtered) {
      if (!byDate.has(it.publishDate)) byDate.set(it.publishDate, []);
      byDate.get(it.publishDate).push(it);
    }

    const [year, month] = selectedMonth.split('-').map(Number);
    const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0=Sun..6=Sat (2026-12-01 = 2 Tue)
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const pad2 = (n) => String(n).padStart(2, '0');

    const cells = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push('<div class="cal-cell pad" aria-hidden="true"></div>');
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${pad2(month)}-${pad2(day)}`;
      const wd = (firstWeekday + day - 1) % 7;
      const isToday = dateStr === cal.today;
      const isTom = dateStr === cal.tomorrow;
      const flag = isToday ? '<span class="flag" style="background:var(--sky)">TODAY</span>' : isTom ? '<span class="flag">D+1</span>' : '';
      const evs = (byDate.get(dateStr) || []).sort((a, b) => String(a.publishSlotTime || '18:30').localeCompare(String(b.publishSlotTime || '18:30')));

      const evHtml = evs.length
        ? `<div class="cal-events">${evs.map((it) => {
            const m = STATUS_META[it.status] || { label: it.status, color: '#64748b' };
            const is100d = it.track === '100drivers';
            return `
              <button class="cal-ev ${is100d ? 'is-100d' : ''}" type="button" style="--sc:${m.color}" data-folder="${esc(it.folderName)}" title="${esc(it.title)} (${esc(m.label)})">
                <div class="ev-top">
                  ${is100d ? `<span class="badge-100d">100D</span><span>12:00</span>` : `<span>18:30</span><span>D${esc(it.day)}</span>`}
                  <i class="ev-dot" title="${esc(m.label)}"></i>
                </div>
                <div class="ev-ti">${esc(it.title)}</div>
              </button>
            `;
          }).join('')}</div>`
        : '<div class="day-empty">—</div>';

      cells.push(`
        <div class="cal-cell ${isToday ? 'today' : ''} ${isTom ? 'tomorrow' : ''}">
          <div class="d ${wd === 0 ? 'sun' : wd === 6 ? 'sat' : ''}">
            <b>${day}</b>
            ${flag}
          </div>
          ${evHtml}
        </div>
      `);
    }
    // Trailing empty cells to complete final week row cleanly
    const trailing = (7 - ((firstWeekday + daysInMonth) % 7)) % 7;
    for (let i = 0; i < trailing; i++) {
      cells.push('<div class="cal-cell pad" aria-hidden="true"></div>');
    }

    grid.innerHTML = cells.join('');
    $$('.cal-ev', grid).forEach((btn) => {
      btn.addEventListener('click', () => openDayModal(btn.dataset.folder));
    });
  }

  // ───────── Exports & Video tab (Project Folder Filter Pills: ALL / Short / 100 Days 100 Drivers) ─────────
  function renderExports(st) {
    const kits = st.exports || [];
    const projMap = new Map();
    for (const k of kits) {
      const p = k.project || (k.track === '100drivers' ? '100-days-100-drivers' : 'Short');
      const lbl = k.projectLabel || (p === '100-days-100-drivers' ? '100 Days 100 Drivers' : p);
      if (!projMap.has(p)) projMap.set(p, { id: p, label: lbl, count: 0 });
      projMap.get(p).count++;
    }

    const head = $('#tab-exports .section-head');
    if (head) {
      let bar = $('#expFilters', head);
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'expFilters';
        bar.className = 'track-group';
        head.appendChild(bar);
      }
      const order = ['Short', '100-days-100-drivers', ...[...projMap.keys()].filter((p) => p !== 'Short' && p !== '100-days-100-drivers')];
      const pills = [`<button class="f-chip track-chip ${expProjectFilter === 'all' ? 'active' : ''}" type="button" data-proj="all">ALL<b>${kits.length}</b></button>`];
      for (const p of order) {
        const info = projMap.get(p);
        if (!info) continue;
        const is100d = p === '100-days-100-drivers';
        pills.push(`<button class="f-chip track-chip ${is100d ? 'track-100d' : ''} ${expProjectFilter === p ? 'active' : ''}" type="button" data-proj="${esc(p)}">${esc(info.label)}<b>${info.count}</b></button>`);
      }
      bar.innerHTML = pills.join('');
      $$('[data-proj]', bar).forEach((b) => {
        b.addEventListener('click', () => { expProjectFilter = b.dataset.proj; renderExports(state); });
      });
    }

    const shown = expProjectFilter === 'all'
      ? kits
      : kits.filter((k) => (k.project || (k.track === '100drivers' ? '100-days-100-drivers' : 'Short')) === expProjectFilter);

    $('#expCount').textContent = `${shown.length} / ${kits.length} Publish Kits · Click to watch & copy caption`;
    const grid = $('#expGrid');
    if (!grid) return;
    if (!shown.length) {
      grid.innerHTML = `<div class="glass-card">ยังไม่มีไฟล์ในโฟลเดอร์โปรเจกต์นี้</div>`;
      return;
    }
    grid.innerHTML = shown.map((k) => {
      const v = k.versions[0] || {};
      const stMeta = k.calendarStatus ? (STATUS_META[k.calendarStatus] || { label: k.calendarStatus, color: '#94a3b8' }) : null;
      const title = k.calendarTitle || v.title || k.slug;
      const is100d = k.track === '100drivers' || k.project === '100-days-100-drivers';
      const projTag = is100d ? '100D' : (k.projectLabel || k.project || 'Short');
      const cover = v.coverUrl
        ? `<img src="${esc(v.coverUrl)}" alt="${esc(title)}" loading="lazy">`
        : `<div style="width:100%;height:100%;display:grid;place-items:center;color:var(--dim);font-family:var(--mono);font-size:11px">NO COVER</div>`;
      return `
        <div class="exp-card" data-folder="${esc(k.folder)}">
          <div class="exp-cover">
            ${cover}
            <div class="ver">
              <span class="${is100d ? 'ver-100d' : 'ver-proj'}">${esc(projTag)}</span>
              <span>${esc(k.latest)}</span>
              ${k.day != null ? `<span>D${esc(k.day)}</span>` : ''}
            </div>
            ${v.mp4Url ? `<div class="play">▶</div>` : ''}
          </div>
          <div class="exp-meta">
            <div class="ti">${esc(title)}</div>
            <div class="mm">
              <span>${esc(k.date)}</span>
              ${v.durationSec ? `<span>${esc(v.durationSec)}s</span>` : ''}
              <span>${fmtBytes(v.mp4Bytes)}</span>
              ${stMeta ? `<span class="st-pill" style="--c:${stMeta.color}">${esc(stMeta.label)}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');
    $$('.exp-card', grid).forEach((card) => {
      card.addEventListener('click', () => openExportModal(card.dataset.folder));
    });
  }

  // ───────── Pre-Render Preview tab (Fast Draft MP4 + Live HTML Preview) ─────────
  function renderPreviews(st) {
    const list = st.previews || [];
    const draftCount = list.filter((p) => p.hasDraftMp4).length;
    const cntEl = $('#prevCount');
    if (cntEl) cntEl.textContent = `${list.length} HyperFrames projects · ${draftCount} Fast Draft MP4 ready · Click to preview`;
    const grid = $('#prevGrid');
    if (!grid) return;
    if (!list.length) {
      grid.innerHTML = `<div class="glass-card" style="grid-column:1/-1">ยังไม่มีโปรเจกต์ใน <code>hyperframes/</code></div>`;
      return;
    }
    grid.innerHTML = list.map((p) => `
      <button class="prev-card ${p.hasDraftMp4 ? 'has-draft' : ''}" type="button" data-project="${esc(p.project)}">
        <div class="pv-badges">
          ${p.hasDraftMp4 ? `<span class="st-pill" style="--c:var(--emerald)">▶ Fast Draft ${p.draftSizeMB != null ? p.draftSizeMB + ' MB' : 'MP4'}</span>` : ''}
          ${p.hasLiveHtml ? `<span class="st-pill" style="--c:var(--sky)">⚡ Live HTML</span>` : ''}
          ${p.durationSec ? `<span class="ser">${esc(p.durationSec)}s</span>` : ''}
        </div>
        <div class="pv-ti">${esc(p.title)}</div>
        <div class="pv-slug">hyperframes/${esc(p.project)}/</div>
        <div class="pv-meta">
          <span>${esc(fmtBkkShort(p.updatedAt))}</span>
          <span style="color:#fbbf24">เปิด Preview →</span>
        </div>
      </button>
    `).join('');
    $$('.prev-card', grid).forEach((card) => {
      card.addEventListener('click', () => openPreviewModal(card.dataset.project));
    });
  }

  function seekLiveIframe(iframe, t) {
    try {
      const win = iframe?.contentWindow;
      const doc = iframe?.contentDocument;
      if (!win || !doc) return;
      if (win.__hf && typeof win.__hf.seek === 'function') {
        win.__hf.seek(t);
      }
      if (win.__timelines && typeof win.__timelines === 'object') {
        for (const tl of Object.values(win.__timelines)) {
          if (tl && typeof tl.pause === 'function') tl.pause();
          if (tl && typeof tl.time === 'function') tl.time(t);
          else if (tl && typeof tl.seek === 'function') tl.seek(t);
        }
      }
      const ev = new win.CustomEvent('hf-seek', { detail: { time: t, frame: Math.round(t * 60) } });
      win.dispatchEvent(ev);
      doc.dispatchEvent(ev);
      doc.querySelectorAll('video').forEach((v) => {
        const start = Number(v.dataset.start || 0);
        const rel = t - start;
        if (rel >= 0 && (!Number.isFinite(v.duration) || rel <= v.duration)) {
          if (Math.abs(v.currentTime - rel) > 0.12) {
            try { v.currentTime = rel; } catch { /* */ }
          }
        }
      });
    } catch { /* ignore cross-frame init race */ }
  }

  function openPreviewModal(project, forcedMode = null) {
    stopLiveLoop();
    const p = (state?.previews || []).find((x) => x.project === project);
    if (!p) return;
    const mode = forcedMode || (p.hasDraftMp4 ? 'draft' : 'live');
    const dur = Number(p.durationSec) || 40;

    openModal(`
      <div class="card-k">PRE-RENDER PREVIEW · hyperframes/${esc(p.project)}/</div>
      <h3>${esc(p.title)}</h3>
      <div class="prev-mode-bar">
        <button class="prev-mode-btn ${mode === 'draft' ? 'active' : ''}" type="button" id="pmDraft" ${p.hasDraftMp4 ? '' : 'disabled'}>▶ Fast Draft MP4${p.draftSizeMB != null ? ` (${p.draftSizeMB} MB)` : ''}</button>
        <button class="prev-mode-btn ${mode === 'live' ? 'active' : ''}" type="button" id="pmLive" ${p.hasLiveHtml ? '' : 'disabled'}>⚡ Live HTML Preview</button>
      </div>
      <div class="prev-stage">
        <div class="prev-phone">
          ${mode === 'draft' && p.draftUrl
            ? `<video controls autoplay playsinline preload="auto" src="${esc(p.draftUrl)}"></video>`
            : `<iframe id="liveFrame" src="${esc(p.liveUrl)}" title="${esc(p.title)}"></iframe>`}
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="kv">
            <span>PROJECT</span><div><code>hyperframes/${esc(p.project)}/</code></div>
            <span>DURATION</span><div>${p.durationSec ? `${esc(p.durationSec)}s` : 'Auto-detect'}</div>
            <span>UPDATED</span><div>${esc(fmtBkkShort(p.updatedAt))}</div>
            <span>MODE</span><div>${mode === 'draft' ? 'Fast Draft MP4 (100% lag-free)' : 'Live HTML 9:16 Iframe (0s rebuild)'}</div>
          </div>
          ${mode === 'live' ? `
            <div class="live-ctrl">
              <div class="btns" style="margin:0">
                <button class="btn primary" type="button" id="livePlayBtn">▶ Play</button>
                <button class="btn" type="button" id="liveResetBtn">⏮ 0.0s</button>
              </div>
              <div class="live-scrub-row">
                <input id="liveScrub" type="range" min="0" max="${dur}" step="0.05" value="0">
                <span class="live-time" id="liveTime">0.0s / ${dur.toFixed(1)}s</span>
              </div>
              <div class="muted" style="font-size:11.5px">ลากแถบเวลาเพื่อสครับดูเฟรมสดจาก <code>index.html</code> ได้ทันทีโดยไม่ต้องรอเรนเดอร์</div>
            </div>
          ` : `
            <div class="note" style="margin:0">เล่นไฟล์ <code>preview/draft.mp4</code> แบบลื่นๆ เหมือนวิดีโอจริง ตรวจจังหวะตัดต่อและเสียงก่อนสั่งเรนเดอร์ 60fps ตัวเต็ม</div>
          `}
          <div class="btns">
            ${p.draftUrl ? `<a class="btn" href="${esc(p.draftUrl)}" target="_blank" rel="noopener">⬇️ เปิด Draft MP4</a>` : ''}
            ${p.liveUrl ? `<a class="btn" href="${esc(p.liveUrl)}" target="_blank" rel="noopener">🔗 เปิด Live HTML เต็มจอ</a>` : ''}
          </div>
        </div>
      </div>
    `);

    $('#pmDraft')?.addEventListener('click', () => openPreviewModal(project, 'draft'));
    $('#pmLive')?.addEventListener('click', () => openPreviewModal(project, 'live'));

    if (mode === 'live') {
      const iframe = $('#liveFrame');
      const scrub = $('#liveScrub');
      const timeEl = $('#liveTime');
      const playBtn = $('#livePlayBtn');
      const resetBtn = $('#liveResetBtn');
      let maxDur = dur;
      let curT = 0;
      let playing = false;
      let lastTs = 0;

      const updateTimeUi = () => {
        if (scrub) scrub.value = String(curT);
        if (timeEl) timeEl.textContent = `${curT.toFixed(1)}s / ${maxDur.toFixed(1)}s`;
      };

      const step = (ts) => {
        if (!playing) return;
        const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0;
        lastTs = ts;
        curT += dt;
        if (curT >= maxDur) { curT = 0; }
        seekLiveIframe(iframe, curT);
        updateTimeUi();
        liveRaf = requestAnimationFrame(step);
      };

      iframe?.addEventListener('load', () => {
        try {
          const dAttr = iframe.contentDocument?.querySelector('[data-duration]')?.getAttribute('data-duration');
          if (dAttr && Number(dAttr) > 0) {
            maxDur = Number(dAttr);
            if (scrub) scrub.max = String(maxDur);
          }
        } catch { /* */ }
        seekLiveIframe(iframe, 0);
        updateTimeUi();
      });

      scrub?.addEventListener('input', () => {
        curT = Number(scrub.value) || 0;
        seekLiveIframe(iframe, curT);
        updateTimeUi();
      });

      playBtn?.addEventListener('click', () => {
        playing = !playing;
        playBtn.textContent = playing ? '⏸ Pause' : '▶ Play';
        if (playing) { lastTs = 0; liveRaf = requestAnimationFrame(step); }
        else stopLiveLoop();
      });

      resetBtn?.addEventListener('click', () => {
        curT = 0;
        seekLiveIframe(iframe, 0);
        updateTimeUi();
      });
    }
  }

  // ───────── Memory tab ─────────
  function renderMemory(st) {
    $('#fbCount').textContent = `${st.feedbackTotal ?? 0} logged owner decisions & taste rules`;
    const fbList = $('#fbList');
    if (fbList) {
      const logs = st.feedbackLog || [];
      fbList.innerHTML = logs.length ? logs.map((f) => {
        const col = f.decision === 'approved' ? '#10b981' : f.decision === 'revision' ? '#f43f5e' : '#38bdf8';
        return `
          <div class="fb" style="--c:${col}">
            <div class="h">
              <span>${esc(f.date || f.timestamp || '—')}</span>
              ${f.decision ? `<span class="st-pill" style="--c:${col}">${esc(f.decision)}</span>` : ''}
              ${f.target ? `<span>${esc(f.target)}</span>` : ''}
            </div>
            ${f.feedback ? `<div class="f">${esc(f.feedback)}</div>` : ''}
            ${f.permanentRule ? `<div class="p">★ ${esc(f.permanentRule)}</div>` : ''}
          </div>
        `;
      }).join('') : `<div class="muted">ยังไม่มีบันทึก</div>`;
    }

    const prefList = $('#prefList');
    if (prefList) {
      const learned = st.preferences?.learned || [];
      const identity = st.preferences?.identity || [];
      prefList.innerHTML = [
        ...learned.map((x) => `<div class="pref"><b style="color:#fbbf24">★</b> ${esc(x)}</div>`),
        ...identity.slice(0, 5).map((x) => `<div class="pref"><b style="color:var(--sky)">·</b> ${esc(x)}</div>`),
      ].join('') || `<div class="muted">ไม่พบข้อมูล</div>`;
    }

    const cronBox = $('#cronBox');
    if (cronBox) {
      const c = st.cronLog || {};
      if (!c.available) {
        cronBox.innerHTML = `<div class="muted">ไม่พบ sidecar.log</div>`;
      } else {
        cronBox.innerHTML = `
          <div class="kv">
            <span>SCHEDULE</span><div>${esc(c.schedule || '—')}</div>
            <span>NEXT BKK</span><div>${esc(c.nextCron ? `${c.nextCron.label} (in ${c.nextCron.inLabel})` : fmtBkkShort(c.nextRunUtc))}</div>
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
        swarmBox.innerHTML = `<div class="muted">ไม่มี active swarm</div>`;
      } else {
        const rosterHtml = (sw.members || []).map((m) => {
          const c = AGENT_STATE_COLOR[m.state] || '#64748b';
          return `<span class="st-pill" style="--c:${c}">${esc(m.name)} · ${esc(m.state)}</span>`;
        }).join('');
        const postsHtml = (sw.board || []).slice(0, 6).map((p) =>
          `<div class="post"><b>#${esc(p.seq)} ${esc(p.agent)}</b><em>${esc(p.time || '')}</em><div>${esc(p.text)}</div></div>`
        ).join('');
        swarmBox.innerHTML = `<div class="roster">${rosterHtml}</div><div>${postsHtml}</div>`;
      }
    }
  }

  // ───────── Quick Copy Popover ─────────
  function initQuickPopover() {
    const list = $('#quickList');
    const pop = $('#quickPop');
    const btn = $('#btnQuick');
    if (!list || !pop || !btn) return;
    list.innerHTML = QUICK_COMMANDS.map((c, i) =>
      `<button class="pop-item" type="button" data-qidx="${i}">${esc(c.label)}<span>${esc(c.tag)}</span></button>`
    ).join('');
    $$('.pop-item', list).forEach((b) => {
      b.addEventListener('click', () => {
        const item = QUICK_COMMANDS[Number(b.dataset.qidx)];
        if (item) copyText(item.cmd, `คัดลอก "${item.label}" แล้ว`);
        pop.hidden = true;
      });
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      pop.hidden = !pop.hidden;
    });
    document.addEventListener('click', (e) => {
      if (!pop.hidden && !e.target.closest('.quick-wrap')) pop.hidden = true;
    });
  }

  // ───────── Modals ─────────
  function openAgentModal(id) {
    const a = (state?.agents || []).find((x) => x.id === id);
    if (!a) return;
    const stCol = AGENT_STATE_COLOR[a.state] || '#64748b';
    openModal(`
      <div class="card-k">STUDIO POD TELEMETRY</div>
      <h3>${esc(a.name)} <span class="st-pill" style="--c:${stCol}">${esc(a.state)}</span></h3>
      <div class="muted" style="margin-bottom:14px">${esc(a.role)}</div>
      <div class="kv">
        <span>CURRENT TASK</span><div>${esc(a.currentTask)}</div>
        <span>LAST ACTIVE</span><div>${esc(fmtBkkShort(a.lastActive))}</div>
        ${a.swarm ? `<span>MODEL</span><div>${esc(a.swarm.model || '—')} (${esc(a.swarm.state)})</div>` : ''}
      </div>
      <div class="btns">
        <button class="btn" type="button" id="inspCopy">📋 Copy สถานะ</button>
        <button class="btn" type="button" id="inspReset">Reset Camera</button>
      </div>
    `);
    $('#inspCopy')?.addEventListener('click', () => copyText(`${a.name} [${a.state}]: ${a.currentTask}`, 'คัดลอกสถานะแล้ว'));
    $('#inspReset')?.addEventListener('click', () => { window.GarageScene3D?.resetView(); closeModal(); });
  }

  function openDayModal(dayOrFolder) {
    const allItems = state?.calendar?.dualItems || state?.calendar?.items || [];
    const it = typeof dayOrFolder === 'string'
      ? allItems.find((x) => x.folderName === dayOrFolder)
      : (state?.calendar?.items || []).find((x) => x.day === dayOrFolder);
    if (!it) return;
    const is100d = it.track === '100drivers';
    const m = STATUS_META[it.status] || { label: it.status, color: '#94a3b8', th: it.status };
    const kit = (state?.exports || []).find((k) => k.folder === it.folderName);
    openModal(`
      <div class="card-k">${is100d ? `100 DAYS 100 DRIVERS · DAY ${esc(it.day)} / 100` : `DAY ${esc(it.day)}`} · ${esc(it.publishDate)} (${esc(it.publishSlotTime || '18:30')} BKK)</div>
      <h3>${esc(it.title)}</h3>
      <div class="btns">
        ${is100d ? `<span class="badge-100d">100D · 12:00</span>` : ''}
        <span class="st-pill" style="--c:${m.color}">${esc(m.label)} · ${esc(m.th)}</span>
        ${it.series ? `<span class="ser">${esc(it.series)}</span>` : ''}
        ${is100d && it.overallRating != null ? `<span class="ser" style="color:#fbbf24">★ ${esc(it.overallRating)}/10 ${it.rank ? `(${esc(it.rank)})` : ''}</span>` : ''}
        ${it.hasScript ? `<span class="ser" style="color:var(--emerald)">📝 Script Ready</span>` : ''}
      </div>
      <div class="kv">
        <span>PUBLISH AT</span><div>${esc(it.publishAt || it.publishDate + (is100d ? ' 12:00 BKK' : ' 18:30 BKK'))}</div>
        <span>FOLDER</span><div><code>${esc(it.folderName || '—')}</code></div>
        ${it.driver ? `<span>DRIVER</span><div>${esc(it.driver)}</div>` : ''}
        ${it.hook ? `<span>HOOK</span><div>${esc(it.hook)}</div>` : ''}
        ${it.threeActSummary ? `<span>3-ACT ARC</span><div>${esc(it.threeActSummary)}</div>` : ''}
        ${it.youtubeVideoId ? `<span>YOUTUBE ID</span><div><code>${esc(it.youtubeVideoId)}</code></div>` : ''}
      </div>
      <div class="btns">
        ${kit ? `<button class="btn primary" type="button" id="dayOpenExp">▶ เปิด Video Player &amp; Publish Kit</button>` : ''}
        <button class="btn" type="button" id="dayCopyCmd">📋 Copy คำสั่งผลิต ${is100d ? `100D Day ${esc(it.day)}` : `Day ${esc(it.day)}`}</button>
      </div>
    `);
    $('#dayOpenExp')?.addEventListener('click', () => openExportModal(kit.folder));
    $('#dayCopyCmd')?.addEventListener('click', () => copyText(`เริ่มผลิตคลิป ${is100d ? '100 Days 100 Drivers ' : ''}Day ${it.day} (${it.publishDate}) — ${it.title}`, 'คัดลอกคำสั่งแล้ว'));
  }

  function openExportModal(folder, verNum = null) {
    const kit = (state?.exports || []).find((k) => k.folder === folder);
    if (!kit || !kit.versions.length) return;
    const v = (verNum != null ? kit.versions.find((x) => x.n === verNum) : null) || kit.versions[0];
    const title = v.title || kit.calendarTitle || kit.slug;

    const verBtns = kit.versions.length > 1
      ? kit.versions.map((x) => `<button class="btn ${x.n === v.n ? 'primary' : ''}" type="button" data-ver="${x.n}">${esc(x.version)}</button>`).join('')
      : `<span class="st-pill" style="--c:var(--sky)">${esc(v.version)}</span>`;

    openModal(`
      <div class="card-k">PUBLISH KIT · ${esc(kit.folder)}</div>
      <h3>${esc(title)}</h3>
      <div class="btns">${verBtns}</div>
      <div class="player">
        <div>
          ${v.mp4Url
            ? `<video controls playsinline preload="metadata" ${v.coverUrl ? `poster="${esc(v.coverUrl)}"` : ''} src="${esc(v.mp4Url)}"></video>`
            : (v.coverUrl ? `<img src="${esc(v.coverUrl)}" style="width:100%;border-radius:12px">` : '<div class="glass-card">ไม่พบ MP4</div>')}
          <div class="btns">
            ${v.coverUrl ? `<a class="btn" href="${esc(v.coverUrl)}" target="_blank" rel="noopener">🖼️ เปิดปก Cover</a>` : ''}
            ${v.mp4Url ? `<a class="btn" href="${esc(v.mp4Url)}" target="_blank" rel="noopener">⬇️ เปิด MP4</a>` : ''}
          </div>
        </div>
        <div>
          <div class="kv">
            <span>DATE</span><div>${esc(kit.date)} ${kit.day != null ? `(Day ${kit.day})` : ''}</div>
            <span>FILE</span><div>${fmtBytes(v.mp4Bytes)}${v.durationSec ? ` · ${v.durationSec}s` : ''}</div>
            <span>RENDERED</span><div>${esc(fmtBkkShort(v.renderedAt))}</div>
            ${kit.youtubeVideoId ? `<span>YOUTUBE</span><div><code>${esc(kit.youtubeVideoId)}</code></div>` : ''}
          </div>
          ${v.title ? `
            <div class="card-k" style="margin-top:10px">YOUTUBE SHORTS TITLE</div>
            <div class="caption" style="max-height:70px">${esc(v.title)}</div>
            <div class="btns"><button class="btn" type="button" id="cpTitle">📋 Copy Title</button></div>
          ` : ''}
          <div class="card-k" style="margin-top:10px">CAPTION &amp; HASHTAGS</div>
          <div class="caption">${esc(v.caption || 'ไม่พบไฟล์ -caption.md')}</div>
          <div class="btns">
            ${v.caption ? `<button class="btn primary" type="button" id="cpCaption">📋 Copy Caption + #Hashtags</button>` : ''}
            ${v.pinnedComment ? `<button class="btn" type="button" id="cpPin">💬 Copy Pinned Comment</button>` : ''}
          </div>
        </div>
      </div>
    `);
    $$('[data-ver]', $('#modalCard')).forEach((b) => b.addEventListener('click', () => openExportModal(folder, Number(b.dataset.ver))));
    $('#cpTitle')?.addEventListener('click', () => copyText(v.title, 'คัดลอก YouTube Title แล้ว'));
    $('#cpCaption')?.addEventListener('click', () => copyText(v.caption, 'คัดลอก Caption + #Hashtags แล้ว'));
    $('#cpPin')?.addEventListener('click', () => copyText(v.pinnedComment, 'คัดลอก Pinned Comment แล้ว'));
  }

  function openShiftModal() {
    const cal = state?.calendar || {};
    const defDate = cal.nextUnpublished?.publishDate || cal.tomorrow || cal.today || bkkNowParts(Date.now()).date;
    openModal(`
      <div class="card-k">QUOTA-SAFE PLAN DEFERRAL</div>
      <h3>⏭️ เลื่อนแผนคลิปที่ยังไม่ลงออกไป +N วัน</h3>
      <div class="note">
        คลิปที่สถานะ <b>published</b> จะไม่ถูกแตะต้อง ระบบจะเลื่อนเฉพาะสล็อตที่ยังไม่ลงตั้งแต่วันที่เลือกออกไป +N วัน พร้อมรีเนมโฟลเดอร์ Briefs และอัปเดตปฏิทินอัตโนมัติ
      </div>
      <div class="row2">
        <div class="field"><label for="shDate">START FROM DATE</label><input id="shDate" type="date" value="${esc(defDate)}"></div>
        <div class="field"><label for="shDays">SHIFT DAYS (1–14)</label><input id="shDays" type="number" min="1" max="14" value="1"></div>
      </div>
      <div class="field"><label for="shReason">REASON</label><input id="shReason" type="text" value="AI quota limit reached" maxlength="160"></div>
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
          showToast(dryRun ? '✓ Dry Run สำเร็จ' : `✓ เลื่อนแผน +${days} วันเรียบร้อย!`);
          if (!dryRun) fetchStateOnce();
        } else {
          showToast(`⚠ ${data.error || 'ไม่สำเร็จ'}`);
        }
      } catch (e) {
        out.textContent = `Error: ${e.message}`;
        showToast('⚠ เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
      } finally {
        bDry.disabled = bRun.disabled = false;
      }
    };
    $('#shDry')?.addEventListener('click', () => runShift(true));
    $('#shRun')?.addEventListener('click', () => runShift(false));
  }

  // ───────── Tabs & State ─────────
  function switchTab(name) {
    $$('.seg-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === `tab-${name}`));
    window.GarageScene3D?.setActive(name === 'studio');
  }

  function applyState(next) {
    if (!next || !next.ok) return;
    state = next;
    if (typeof next.serverTimeMs === 'number') clockOffsetMs = next.serverTimeMs - Date.now();
    tickClocks();
    renderTopbar(next);
    renderRail(next);
    renderCalendar(next);
    renderExports(next);
    renderPreviews(next);
    renderMemory(next);
    window.GarageScene3D?.update(next);
  }

  // ───────── SSE + fallback polling ─────────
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
      applyState(await r.json());
    } catch { /* retry */ }
  }
  function connectSSE() {
    if (typeof EventSource === 'undefined') {
      setLiveStatus('on', 'POLL');
      pollTimer = setInterval(fetchStateOnce, 4000);
      return;
    }
    const es = new EventSource('/api/events');
    es.addEventListener('state', (e) => {
      setLiveStatus('on', 'LIVE');
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      try { applyState(JSON.parse(e.data)); } catch { /* */ }
    });
    es.onopen = () => {
      setLiveStatus('on', 'LIVE');
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    };
    es.onerror = () => {
      setLiveStatus('off', 'SYNC');
      if (!pollTimer) pollTimer = setInterval(fetchStateOnce, 4000);
    };
  }

  // ───────── Direct Web Command Bar ─────────
  function showCommandDrawer(title, html) {
    const dr = $('#cmdDrawer');
    const dt = $('#cmdDrawerTitle');
    const db = $('#cmdDrawerBody');
    if (!dr || !dt || !db) return;
    dt.textContent = title;
    db.innerHTML = html;
    dr.hidden = false;
  }

  function renderCommandHistory(list) {
    if (!list || !list.length) {
      showCommandDrawer('COMMAND HISTORY', '<div class="muted">ยังไม่มีประวัติคำสั่งจากหน้าเว็บ</div>');
      return;
    }
    const html = list.slice(0, 8).map((c) => `
      <div class="cmd-hist-row">
        <div>
          <b>${esc(c.targetLabel?.split(' ')[0] || c.target)}</b> · ${esc(c.text)}
          ${c.summary ? `<div class="muted" style="font-size:11px">${esc(c.summary)}${c.conversationId ? ` · <code>${esc(c.conversationId.slice(0, 8))}</code>` : ''}</div>` : ''}
        </div>
        <em>${esc((c.at || '').slice(11, 16))}</em>
      </div>
    `).join('');
    showCommandDrawer(`COMMAND HISTORY (${list.length})`, html);
  }

  function initCommandBar() {
    const form = $('#cmdForm');
    const input = $('#cmdInput');
    const targetSel = $('#cmdTarget');
    const sendBtn = $('#btnCmdSend');
    const histBtn = $('#btnCmdHist');
    const closeBtn = $('#btnCloseDrawer');
    const drawer = $('#cmdDrawer');
    if (!form || !input) return;

    closeBtn?.addEventListener('click', () => { if (drawer) drawer.hidden = true; });

    histBtn?.addEventListener('click', async () => {
      if (drawer && !drawer.hidden && $('#cmdDrawerTitle')?.textContent.startsWith('COMMAND HISTORY')) {
        drawer.hidden = true;
        return;
      }
      try {
        const r = await fetch('/api/commands', { cache: 'no-store' });
        const d = await r.json();
        renderCommandHistory(d.commands || []);
      } catch {
        renderCommandHistory(state?.recentCommands || []);
      }
    });

    targetSel?.addEventListener('change', () => {
      const names = { acker: 'คุณ Acker', apex: 'คุณ Apex', nitro: 'คุณ Nitro', radar: 'คุณ Radar' };
      const nm = names[targetSel.value] || 'คุณ Acker';
      input.placeholder = `สั่งงาน${nm} ได้เลย เช่น ตัด Day 4 เลย / เช็กคิว / เลื่อนแผน +1 วัน...`;
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      const target = targetSel?.value || 'acker';
      if (!text) return;
      sendBtn.disabled = true;
      try {
        const headers = { 'Content-Type': 'application/json', 'X-Ackermann-Office': '1' };
        const tok = getSidecarToken();
        if (tok) headers['X-Sidecar-Token'] = tok;
        const resp = await fetch('/api/command', {
          method: 'POST',
          headers,
          body: JSON.stringify({ text, target }),
        });
        const data = await resp.json().catch(() => ({ ok: false, error: `HTTP ${resp.status}` }));
        if (data.ok) {
          input.value = '';
          if (data.mode === 'antigravity_live') {
            showToast(`✓ ${data.message}`);
            showCommandDrawer('🟢 SENT TO ANTIGRAVITY AI', `
              <div><b>${esc(data.message)}</b></div>
              ${data.conversationId ? `<div class="muted">Conversation ID: <code>${esc(data.conversationId)}</code></div>` : ''}
            `);
          } else if (data.mode === 'local_queue') {
            showToast(`✓ ${data.message}`);
            showCommandDrawer('⚡ LOCAL STUDIO QUEUE', `
              <div><b>${esc(data.message)}</b></div>
              ${data.summary ? `<div style="color:#fbbf24">${esc(data.summary)}</div>` : ''}
            `);
            fetchStateOnce();
          } else {
            if (data.copiedText) copyText(data.copiedText, 'คัดลอกคำสั่งไว้ในคลิปบอร์ดแล้ว');
            showCommandDrawer('🟡 LOCAL MODE · CLIPBOARD READY', `
              <div><b>${esc(data.message)}</b></div>
              <div class="muted" style="font-size:11.5px">${esc(data.hint || '')}</div>
            `);
          }
        } else {
          showToast(`⚠ ${data.error || 'ส่งคำสั่งไม่สำเร็จ'}`);
          showCommandDrawer('⚠ COMMAND ERROR', `<div style="color:var(--crimson)">${esc(data.error || 'Unknown error')}</div>`);
        }
      } catch (err) {
        showToast('⚠ เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
      } finally {
        sendBtn.disabled = false;
        input.focus();
      }
    });
  }

  // ───────── Boot ─────────
  function boot() {
    $$('.seg-tab').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
    $('#btnShift')?.addEventListener('click', openShiftModal);
    $('#btnResetCam')?.addEventListener('click', () => {
      focusedAgent = null;
      $$('.agent-row').forEach((b) => b.classList.remove('focus'));
      window.GarageScene3D?.resetView();
    });

    const modal = $('#modal');
    modal?.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal && !modal.hidden) closeModal(); });

    initQuickPopover();
    initCommandBar();

    const cv = $('#studio3d');
    if (cv && window.GarageScene3D) {
      window.GarageScene3D.init(cv, {
        onClickAgent: (id) => selectAgent(id, true),
        onProject: (pts) => updatePodLabels(pts),
        onReady: () => $('#loadingPill')?.classList.add('done'),
      });
    }

    tickClocks();
    setInterval(tickClocks, 1000);
    fetchStateOnce();
    connectSSE();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
