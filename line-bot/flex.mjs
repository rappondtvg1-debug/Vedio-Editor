/**
 * Ackermann Thailand — Clean Thai LINE Flex Message Builders & Quick Reply Bar
 * Zero code jargon; mobile-first dark motorsport card design.
 */

const STATUS_THAI = {
  published: { label: 'ลงแล้ว', color: '#22c55e' },
  approved_to_publish: { label: 'รออัป YouTube', color: '#38bdf8' },
  ready_for_review: { label: 'รอคุณตรวจ', color: '#f59e0b' },
  scripted: { label: 'รอตัดต่อ', color: '#a855f7' },
  calendar_approved: { label: 'วางแผนแล้ว', color: '#94a3b8' },
  producing: { label: 'กำลังตัดต่อ', color: '#f97316' },
  revision_requested: { label: 'กำลังแก้คลิป', color: '#ef4444' },
};

const MONTHS_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

export function formatDateThai(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return isoDate || '-';
  const [, m, d] = isoDate.split('-');
  return `${Number(d)} ${MONTHS_TH[Number(m) - 1]}`;
}

export function statusThai(status) {
  return STATUS_THAI[status] || { label: status || '-', color: '#94a3b8' };
}

export function quickReplyBar() {
  return {
    items: [
      { type: 'action', action: { type: 'message', label: 'สถานะล่าสุด', text: 'สถานะ' } },
      { type: 'action', action: { type: 'message', label: 'คิว 5 วัน', text: 'คิว' } },
      { type: 'action', action: { type: 'message', label: 'ดูคลิปล่าสุด', text: 'ดูคลิปล่าสุด' } },
      { type: 'action', action: { type: 'message', label: 'คำสั่งทั้งหมด', text: 'ช่วย' } },
    ],
  };
}

export function buildStatusFlex({ trackA, trackB }) {
  const pubA = trackA?.items ? trackA.items.filter((i) => i.status === 'published').length : 0;
  const totalA = trackA?.items?.length || 0;
  const nextA = trackA?.items?.find((i) => i.status !== 'published');

  const pubB = trackB?.items ? trackB.items.filter((i) => i.status === 'published').length : 0;
  const readyB = trackB?.items ? trackB.items.filter((i) => i.status === 'approved_to_publish').length : 0;
  const totalB = trackB?.items?.length || 0;
  const nextB = trackB?.items?.find((i) => i.status !== 'published');

  return {
    type: 'flex',
    altText: `สถานะ Ackermann Studio: Track A ${pubA}/${totalA} | 100D ${pubB}/${totalB}`,
    quickReply: quickReplyBar(),
    contents: {
      type: 'bubble',
      styles: {
        header: { backgroundColor: '#111827' },
        body: { backgroundColor: '#0f172a' },
        footer: { backgroundColor: '#0f172a' },
      },
      header: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'ACKERMANN STUDIO', color: '#ef4444', weight: 'bold', size: 'xs' },
          { type: 'text', text: 'สถานะคิวคลิปวันนี้', color: '#ffffff', weight: 'bold', size: 'lg', margin: 'xs' },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'md',
        paddingAll: '16px',
        contents: [
          {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#1e293b',
            cornerRadius: '10px',
            paddingAll: '12px',
            contents: [
              {
                type: 'box',
                layout: 'horizontal',
                contents: [
                  { type: 'text', text: 'Track A (18:30)', color: '#f8fafc', weight: 'bold', size: 'sm', flex: 1 },
                  { type: 'text', text: `ลงแล้ว ${pubA}/${totalA}`, color: '#22c55e', weight: 'bold', size: 'sm', align: 'end' },
                ],
              },
              {
                type: 'text',
                text: nextA ? `ถัดไป ${formatDateThai(nextA.publishDate)}: ${nextA.title}` : 'ครบทั้งเดือนแล้ว',
                color: '#cbd5e1',
                size: 'xs',
                wrap: true,
                margin: 'sm',
              },
            ],
          },
          {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#1e293b',
            cornerRadius: '10px',
            paddingAll: '12px',
            contents: [
              {
                type: 'box',
                layout: 'horizontal',
                contents: [
                  { type: 'text', text: '100 Drivers (12:00)', color: '#f8fafc', weight: 'bold', size: 'sm', flex: 1 },
                  {
                    type: 'text',
                    text: readyB ? `ลงแล้ว ${pubB}/${totalB} (รออัป ${readyB})` : `ลงแล้ว ${pubB}/${totalB}`,
                    color: '#38bdf8',
                    weight: 'bold',
                    size: 'xs',
                    align: 'end',
                  },
                ],
              },
              {
                type: 'text',
                text: nextB ? `ถัดไป ${formatDateThai(nextB.publishDate)}: ${nextB.title}` : 'ครบซีรีส์แล้ว',
                color: '#cbd5e1',
                size: 'xs',
                wrap: true,
                margin: 'sm',
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'horizontal',
        spacing: 'sm',
        paddingAll: '12px',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#ef4444',
            height: 'sm',
            action: { type: 'message', label: 'ดูคิว 5 วัน', text: 'คิว' },
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: { type: 'message', label: 'ดูคลิปล่าสุด', text: 'ดูคลิปล่าสุด' },
          },
        ],
      },
    },
  };
}

export function buildQueueFlex({ trackA, trackB }) {
  const nextA = (trackA?.items || []).filter((i) => i.status !== 'published').slice(0, 5);
  const nextB = (trackB?.items || []).filter((i) => i.status !== 'published').slice(0, 5);

  const makeRows = (items) =>
    items.map((item) => {
      const st = statusThai(item.status);
      return {
        type: 'box',
        layout: 'vertical',
        margin: 'sm',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            contents: [
              { type: 'text', text: formatDateThai(item.publishDate), color: '#facc15', weight: 'bold', size: 'xs', flex: 0 },
              { type: 'text', text: st.label, color: st.color, weight: 'bold', size: 'xs', align: 'end' },
            ],
          },
          { type: 'text', text: item.title, color: '#e2e8f0', size: 'xs', wrap: true, margin: 'xs' },
        ],
      };
    });

  return {
    type: 'flex',
    altText: 'คิวลงคลิป 5 วันถัดไป — Ackermann Studio',
    quickReply: quickReplyBar(),
    contents: {
      type: 'bubble',
      styles: {
        header: { backgroundColor: '#111827' },
        body: { backgroundColor: '#0f172a' },
      },
      header: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'UPCOMING SCHEDULE', color: '#facc15', weight: 'bold', size: 'xs' },
          { type: 'text', text: 'คิว 5 วันถัดไป', color: '#ffffff', weight: 'bold', size: 'lg', margin: 'xs' },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'md',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'Track A — คลิปหลัก (18:30)', color: '#ef4444', weight: 'bold', size: 'sm' },
          ...makeRows(nextA),
          { type: 'separator', color: '#334155', margin: 'md' },
          { type: 'text', text: 'Track B — 100 Drivers (12:00)', color: '#38bdf8', weight: 'bold', size: 'sm', margin: 'sm' },
          ...makeRows(nextB),
        ],
      },
    },
  };
}

export function buildDraftReviewFlex({ slug, title, trackLabel, publishDate, duration, detail }) {
  const safeSlug = slug || title || 'latest';
  return {
    type: 'flex',
    altText: `พร้อมตรวจ Draft: ${title}`,
    quickReply: quickReplyBar(),
    contents: {
      type: 'bubble',
      styles: {
        header: { backgroundColor: '#111827' },
        body: { backgroundColor: '#0f172a' },
        footer: { backgroundColor: '#0f172a' },
      },
      header: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'PRE-RENDER DRAFT READY', color: '#f59e0b', weight: 'bold', size: 'xs' },
          { type: 'text', text: title || 'คลิปพร้อมตรวจ', color: '#ffffff', weight: 'bold', size: 'md', wrap: true, margin: 'xs' },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        paddingAll: '16px',
        contents: [
          ...(trackLabel ? [{ type: 'text', text: `ช่องทาง: ${trackLabel}`, color: '#94a3b8', size: 'xs' }] : []),
          ...(publishDate ? [{ type: 'text', text: `กำหนดลง: ${formatDateThai(publishDate)}`, color: '#facc15', size: 'xs', weight: 'bold' }] : []),
          ...(duration ? [{ type: 'text', text: `ความยาว: ${duration}`, color: '#cbd5e1', size: 'xs' }] : []),
          ...(detail ? [{ type: 'text', text: detail, color: '#e2e8f0', size: 'xs', wrap: true, margin: 'sm' }] : []),
          { type: 'text', text: 'กดดูวิดีโอด้านบนได้เลย ถ้าโอเคกดปุ่มยืนยันด้านล่างครับ', color: '#94a3b8', size: 'xs', wrap: true, margin: 'md' },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        paddingAll: '12px',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#16a34a',
            height: 'sm',
            action: {
              type: 'postback',
              label: 'ยืนยันลง YouTube',
              data: `action=approve&slug=${encodeURIComponent(safeSlug)}`,
              displayText: `ยืนยัน ${safeSlug}`,
            },
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'postback',
              label: 'ขอแก้คลิปนี้',
              data: `action=revise&slug=${encodeURIComponent(safeSlug)}`,
              displayText: `ขอแก้ ${safeSlug}`,
            },
          },
        ],
      },
    },
  };
}

export function buildUploadedFlex({ title, publishDate, detail, url }) {
  return {
    type: 'flex',
    altText: `อัปโหลด YouTube แล้ว: ${title}`,
    quickReply: quickReplyBar(),
    contents: {
      type: 'bubble',
      styles: {
        header: { backgroundColor: '#052e16' },
        body: { backgroundColor: '#0f172a' },
        footer: { backgroundColor: '#0f172a' },
      },
      header: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'YOUTUBE SHORTS UPLOADED', color: '#4ade80', weight: 'bold', size: 'xs' },
          { type: 'text', text: title || 'อัปโหลดเรียบร้อย', color: '#ffffff', weight: 'bold', size: 'md', wrap: true, margin: 'xs' },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        paddingAll: '16px',
        contents: [
          ...(publishDate ? [{ type: 'text', text: `ตั้งเวลาลง: ${publishDate}`, color: '#facc15', size: 'xs', weight: 'bold' }] : []),
          ...(detail ? [{ type: 'text', text: detail, color: '#cbd5e1', size: 'xs', wrap: true }] : []),
          { type: 'text', text: 'หมายเหตุ: อย่าลืมเช็กสถานะ Public/Scheduled ใน YouTube Studio นะครับ', color: '#94a3b8', size: 'xs', wrap: true, margin: 'sm' },
        ],
      },
      ...(url
        ? {
            footer: {
              type: 'box',
              layout: 'vertical',
              paddingAll: '12px',
              contents: [
                {
                  type: 'button',
                  style: 'primary',
                  color: '#ef4444',
                  height: 'sm',
                  action: { type: 'uri', label: 'เปิด YouTube Studio', uri: url },
                },
              ],
            },
          }
        : {}),
    },
  };
}

export function buildHelpFlex() {
  return {
    type: 'flex',
    altText: 'คำสั่ง LINE — คุณ Acker',
    quickReply: quickReplyBar(),
    contents: {
      type: 'bubble',
      styles: {
        header: { backgroundColor: '#111827' },
        body: { backgroundColor: '#0f172a' },
      },
      header: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'ACKERMANN COMMANDS', color: '#ef4444', weight: 'bold', size: 'xs' },
          { type: 'text', text: 'คำสั่งที่พิมพ์ได้ใน LINE', color: '#ffffff', weight: 'bold', size: 'lg', margin: 'xs' },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: '• สถานะ — เช็กยอดลงคลิปและคิวถัดไป', color: '#e2e8f0', size: 'xs', wrap: true },
          { type: 'text', text: '• คิว — ดูแผน 5 วันถัดไปทั้ง 2 Track', color: '#e2e8f0', size: 'xs', wrap: true },
          { type: 'text', text: '• ดูคลิปล่าสุด — ส่งวิดีโอ Draft ล่าสุดเข้ามาเล่นในแชท', color: '#e2e8f0', size: 'xs', wrap: true },
          { type: 'text', text: '• ตัด 16 — สั่งตัด Pre-Render Draft วันที่ต้องการ', color: '#e2e8f0', size: 'xs', wrap: true },
          { type: 'text', text: '• ยืนยัน — สั่งเรนเดอร์ 60fps + อัป YouTube', color: '#e2e8f0', size: 'xs', wrap: true },
          { type: 'text', text: '• แก้ <ข้อความ> — ส่งฟีดแบ็กแก้คลิปทันที', color: '#e2e8f0', size: 'xs', wrap: true },
        ],
      },
    },
  };
}
