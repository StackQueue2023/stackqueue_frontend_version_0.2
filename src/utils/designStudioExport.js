/**
 * SQ Design Studio — Export Utilities (PNG, JPG, PDF, JSON)
 */

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function renderPageToDataUrl(page, mimeType = 'image/png') {
  const elements = (page?.elements || []).filter(el => !el.hidden);
  const maxX = Math.max(1000, ...elements.map(e => (e.x || 0) + (e.w || 100) + 60));
  const maxY = Math.max(700, ...elements.map(e => (e.y || 0) + (e.h || 100) + 60));

  const canvas = document.createElement('canvas');
  canvas.width = maxX;
  canvas.height = maxY;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const el of elements) {
    ctx.save();
    ctx.globalAlpha = el.opacity !== undefined ? Number(el.opacity) : 1;
    const cx = (el.x || 0) + (el.w || 100) / 2;
    const cy = (el.y || 0) + (el.h || 100) / 2;
    if (el.rotation) {
      ctx.translate(cx, cy);
      ctx.rotate((Number(el.rotation) * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    const x = el.x || 0;
    const y = el.y || 0;
    const w = el.w || 100;
    const h = el.h || 60;
    const r = el.type === 'ellipse' ? Math.min(w, h) / 2 : Number(el.borderRadius || 0);

    if (el.shadow) {
      ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
    }

    roundRectPath(ctx, x, y, w, h, r);
    if (el.bg && el.bg !== 'transparent') {
      ctx.fillStyle = el.bg;
      ctx.fill();
    }

    ctx.shadowColor = 'transparent';
    if (el.borderWidth > 0 && el.borderColor && el.borderColor !== 'transparent') {
      ctx.lineWidth = Number(el.borderWidth);
      ctx.strokeStyle = el.borderColor;
      ctx.stroke();
    }

    if (el.text) {
      ctx.fillStyle = el.textColor || '#0F172A';
      const fSize = Number(el.fontSize || 13);
      const fWeight = el.fontWeight || '600';
      const fFamily = el.fontFamily || 'Inter, sans-serif';
      ctx.font = `${fWeight} ${fSize}px ${fFamily}`;
      ctx.textAlign = el.textAlign || 'center';
      ctx.textBaseline = 'middle';
      const lines = String(el.text).split('\n');
      const lineH = fSize * Number(el.lineHeight || 1.3);
      const startY = cy - ((lines.length - 1) * lineH) / 2;
      const textX = ctx.textAlign === 'left' ? x + 12 : ctx.textAlign === 'right' ? x + w - 12 : cx;
      lines.forEach((line, idx) => {
        ctx.fillText(line, textX, startY + idx * lineH, w - 16);
      });
    }
    ctx.restore();
  }

  return canvas.toDataURL(mimeType, 0.95);
}

export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function exportDesignAsPdf(page, projectName = 'SQ Design') {
  const dataUrl = renderPageToDataUrl(page, 'image/png');
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><html><head><title>${projectName}</title><style>body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff}img{max-width:100%;height:auto}</style></head><body><img src="${dataUrl}" onload="window.print()" /></body></html>`);
  win.document.close();
}

export function exportDesignAsSvg(page, projectName = 'sq-design') {
  if (!page) return false;
  const els = (page.elements || []).filter((e) => e.visible !== false);
  const w = 1440;
  const h = 900;
  const escapeXml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nodes = els.map((el) => {
    const rot = el.rotation ? ` transform="rotate(${el.rotation} ${el.x + el.w / 2} ${el.y + el.h / 2})"` : '';
    if (el.type === 'ellipse') {
      return `<ellipse cx="${el.x + el.w / 2}" cy="${el.y + el.h / 2}" rx="${el.w / 2}" ry="${el.h / 2}" fill="${el.bg || '#ffffff'}" stroke="${el.borderColor || 'none'}" stroke-width="${el.borderWidth || 0}" opacity="${el.opacity ?? 1}"${rot} />`;
    }
    if (el.type === 'path' && el.svgPath) {
      return `<path d="${el.svgPath}" fill="none" stroke="${el.borderColor || '#1E293B'}" stroke-width="${el.borderWidth || 2}" opacity="${el.opacity ?? 1}"${rot} />`;
    }
    const rect = `<rect x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" rx="${el.borderRadius || 0}" fill="${el.bg || 'transparent'}" stroke="${el.borderColor || 'none'}" stroke-width="${el.borderWidth || 0}" opacity="${el.opacity ?? 1}"${rot} />`;
    const txt = el.text ? `<text x="${el.x + (el.padding || 10)}" y="${el.y + (el.fontSize || 14) + (el.padding || 10)}" fill="${el.textColor || '#1E293B'}" font-size="${el.fontSize || 14}" font-family="Inter, sans-serif">${escapeXml(el.text)}</text>` : '';
    return rect + txt;
  }).join('\n  ');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n  <rect width="100%" height="100%" fill="${page.background || '#ffffff'}" />\n  ${nodes}\n</svg>`;
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const safeName = (projectName || 'sq-design').replace(/[^a-z0-9-_]+/gi, '_');
  downloadDataUrl(url, `${safeName}.svg`);
  URL.revokeObjectURL(url);
  return true;
}

export function exportDesignAsJson(studioDoc, projectName = 'sq-design') {
  const blob = new Blob([JSON.stringify({ projectName, exportedAt: new Date().toISOString(), studioDocument: studioDoc }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, `${projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.sqdesign.json`);
  URL.revokeObjectURL(url);
}
