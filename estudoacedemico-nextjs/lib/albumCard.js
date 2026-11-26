// Gera o card frente e verso de um disco (PNG 1080x1700, cantos arredondados)
// e abre o compartilhamento do celular (WhatsApp, salvar em Fotos etc.).

const W = 1080;
const H = 1700;
const PAD = 64;
const R = 56;
const PAPER = '#F7F2E7';
const INK = '#14100D';
const MUTED = '#5A4E3A';
const ACC = '#8C2F1B';
const LINE = '#D8CBA8';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '-apple-system, "Helvetica Neue", Arial, sans-serif';
const MEU = ['Gordinho', 'Luizão', 'Wilson das Neves', 'Luna', 'Eliseu', 'Marçal'];

const isMeu = (name) => MEU.includes((name || '').replace('⭐', '').trim());

function newCanvas() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, R);
  ctx.clip();
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'top';
  return { c, ctx };
}

function wrap(ctx, text, maxw) {
  const words = String(text || '').split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width <= maxw) cur = t;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function footer(ctx) {
  ctx.font = `22px ${SANS}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'right';
  ctx.fillText('SONHO · Fichário de Samba', W - PAD, H - PAD + 4);
  ctx.textAlign = 'left';
}

function toBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

async function drawFront(album) {
  const { c, ctx } = newCanvas();
  const side = W - 2 * PAD;
  const photo = album.photos?.[0];
  const img = await loadImage(photo?.url || photo?.data);

  ctx.fillStyle = LINE;
  ctx.fillRect(PAD - 6, PAD - 6, side + 12, side + 12);
  if (img) {
    const s = Math.min(img.width, img.height);
    const sx = (img.width - s) / 2;
    const sy = (img.height - s) / 2;
    ctx.drawImage(img, sx, sy, s, s, PAD, PAD, side, side);
  } else {
    ctx.fillStyle = '#EDE3D0';
    ctx.fillRect(PAD, PAD, side, side);
    ctx.font = `200px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('💿', W / 2, PAD + side / 2 - 100);
    ctx.textAlign = 'left';
  }

  let y = PAD + side + 56;
  ctx.fillStyle = INK;
  ctx.font = `bold 58px ${SERIF}`;
  for (const ln of wrap(ctx, album.artist, side)) { ctx.fillText(ln, PAD, y); y += 70; }
  ctx.fillStyle = ACC;
  ctx.font = `46px ${SERIF}`;
  for (const ln of wrap(ctx, album.title, side)) { ctx.fillText(ln, PAD, y); y += 58; }
  ctx.fillStyle = MUTED;
  ctx.font = `bold 40px ${SANS}`;
  ctx.fillText(album.year || 'Ano PENDENTE', PAD, y + 8);
  footer(ctx);
  return toBlob(c);
}

// Desenha o verso com escala k; se ctx for null, só mede a altura.
function layoutBack(ctx, album, k) {
  const m = ctx || document.createElement('canvas').getContext('2d');
  m.textBaseline = 'top';
  let y = PAD;
  const maxw = W - 2 * PAD;
  const T = (text, font, color, x = PAD, w = maxw, lh) => {
    m.font = font;
    for (const ln of wrap(m, text, w)) {
      if (ctx) { ctx.fillStyle = color; ctx.fillText(ln, x, y); }
      y += lh || Math.round(parseInt(font.match(/(\d+)px/)[1], 10) * 1.32);
    }
  };
  const px = (n) => Math.max(12, Math.round(n * k));
  const head = (t) => {
    y += px(14);
    if (ctx) { ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke(); }
    y += px(16);
    T(t.toUpperCase(), `bold ${px(26)}px ${SANS}`, ACC);
    y += 4;
  };

  T(`${album.artist} — ${album.title}`, `bold ${px(40)}px ${SERIF}`, INK);
  T(`${album.label || ''} · ${album.year || 'Ano PENDENTE'} · Código: ${album.code || 'PENDENTE'}`, `${px(26)}px ${SANS}`, MUTED);

  head('Faixas e compositores');
  for (const s of ['a', 'b']) {
    const list = (album.tracks || []).filter((t) => t.side === s).sort((a, b) => a.number - b.number);
    if (!list.length) continue;
    T(`Lado ${s.toUpperCase()}`, `bold ${px(26)}px ${SANS}`, INK);
    for (const t of list) {
      T(`${t.number}. ${t.title} — ${(t.composers || []).join(', ')}`, `${px(24)}px ${SANS}`, INK, PAD + 18, maxw - 18);
    }
    y += 6;
  }

  const mus = album.musicians || [];
  const meuCount = new Set(mus.filter((x) => isMeu(x.name)).map((x) => x.name.replace('⭐', '').trim())).size;
  head(`Músicos · MeuTime ${meuCount}/6`);
  if (!mus.length) T('Não creditados no disco (PENDENTE)', `${px(22)}px ${SANS}`, MUTED);
  for (const x of mus) {
    const star = isMeu(x.name);
    const inst = String(x.instrument || '').replace(/ — Conjunto .*?\)$/, '');
    T(`${star ? '★ ' : ''}${x.name.replace('⭐', '').trim()}: ${inst}`, `${px(22)}px ${SANS}`, star ? ACC : INK, PAD, maxw, px(29));
  }

  const prod = album.production_credits || [];
  if (prod.length) {
    head('Produção');
    for (const p of prod) T(`${p.name}: ${p.role}`, `${px(22)}px ${SANS}`, INK, PAD, maxw, px(29));
  }
  return y + PAD;
}

async function drawBack(album) {
  let k = 1;
  while (k > 0.5 && layoutBack(null, album, k) > H - 40) k -= 0.02;
  const { c, ctx } = newCanvas();
  layoutBack(ctx, album, k);
  footer(ctx);
  return toBlob(c);
}

const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').toLowerCase();

export async function renderAlbumCards(album) {
  return Promise.all([drawFront(album), drawBack(album)]);
}

export async function shareAlbumCard(album) {
  const [front, back] = await renderAlbumCards(album);
  const base = `card_${slug(album.artist)}_${slug(album.title)}`;
  const files = [
    new File([front], `${base}_frente.png`, { type: 'image/png' }),
    new File([back], `${base}_verso.png`, { type: 'image/png' }),
  ];
  if (navigator.canShare && navigator.canShare({ files })) {
    try {
      await navigator.share({ files, title: `${album.artist} — ${album.title}` });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  for (const f of files) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}
