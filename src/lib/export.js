// Canvas renderers for the shareable PNGs.
// Everything is drawn from the squad data, so the exported image always
// matches the pitch on screen instead of being a screenshot of the DOM.

import { POSITION_NAMES } from './formations.js'

const PAPER = '#faf7f2'
const INK = '#14131a'
const MUTED = '#6d6a66'

const W = 1080
const H = 1350

function lum(hex) {
  const h = (hex || '#000000').replace('#', '')
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const r = parseInt(n.slice(0, 2), 16) / 255
  const g = parseInt(n.slice(2, 4), 16) / 255
  const b = parseInt(n.slice(4, 6), 16) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ringColor(squad) {
  const primary = squad.primary || '#e4322b'
  return lum(primary) < 0.16 ? squad.accent || '#f7c948' : primary
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, h / 2, w / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

async function preparePhotos(squad) {
  const map = new Map()
  await Promise.all(
    squad.players.map(async (p) => {
      if (p.photo) map.set(p.id, await loadImage(p.photo))
    }),
  )
  return map
}

export async function ensureFonts() {
  if (!document.fonts) return
  const loads = [
    '400 20px Almarai',
    '700 20px Almarai',
    '800 20px Almarai',
    '400 20px Anton',
    '800 20px "Noto Kufi Arabic"',
  ]
  try {
    await Promise.all(loads.map((f) => document.fonts.load(f)))
    await document.fonts.ready
  } catch {
    /* fall back to system fonts */
  }
}

function drawImageCover(ctx, img, cx, cy, r) {
  const size = r * 2
  const s = Math.max(size / img.width, size / img.height)
  const w = img.width * s
  const h = img.height * s
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h)
}

function initialsOf(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'XI'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1)
  return out + '…'
}

function teamLabel(squad, lang) {
  const name = (squad.name || '').trim()
  if (name) return name
  return lang === 'ar' ? 'فريقي' : 'My team'
}

function shortLabel(squad, lang) {
  const s = (squad.short || '').trim()
  if (s) return s
  return initialsOf(squad.name || '')
}

function dateLabel(lang) {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date())
  } catch {
    return ''
  }
}

function drawPitch(ctx, x, y, w, h) {
  // turf: ink with faint mow stripes
  ctx.save()
  ctx.fillStyle = INK
  ctx.fillRect(x, y, w, h)
  const bands = 14
  ctx.fillStyle = 'rgba(250,247,242,0.032)'
  for (let i = 0; i < bands; i += 2) {
    ctx.fillRect(x, y + (h / bands) * i, w, h / bands)
  }

  const line = 'rgba(250,247,242,0.5)'
  ctx.strokeStyle = line
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'

  const pad = 0
  ctx.strokeRect(x + pad + 1.5, y + pad + 1.5, w - pad * 2 - 3, h - pad * 2 - 3)

  // halfway line
  ctx.beginPath()
  ctx.moveTo(x, y + h / 2)
  ctx.lineTo(x + w, y + h / 2)
  ctx.stroke()

  // centre circle + spot
  ctx.beginPath()
  ctx.arc(x + w / 2, y + h / 2, w * 0.155, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x + w / 2, y + h / 2, 4.5, 0, Math.PI * 2)
  ctx.fillStyle = line
  ctx.fill()

  const boxW = w * 0.58
  const boxH = h * 0.145
  const goalW = w * 0.29
  const goalH = h * 0.052

  // both boxes
  for (const top of [true, false]) {
    const by = top ? y : y + h - boxH
    ctx.strokeRect(x + (w - boxW) / 2, by, boxW, boxH)
    const gy = top ? y : y + h - goalH
    ctx.strokeRect(x + (w - goalW) / 2, gy, goalW, goalH)

    const spotY = top ? y + h * 0.105 : y + h - h * 0.105
    ctx.beginPath()
    ctx.arc(x + w / 2, spotY, 3.5, 0, Math.PI * 2)
    ctx.fillStyle = line
    ctx.fill()

    // penalty arc outside the box
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, top ? y + boxH : y, w, top ? h / 2 - boxH : h / 2)
    ctx.clip()
    ctx.beginPath()
    ctx.arc(x + w / 2, spotY, w * 0.125, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // corner arcs
  const corners = [
    [x, y, 0],
    [x + w, y, Math.PI / 2],
    [x + w, y + h, Math.PI],
    [x, y + h, -Math.PI / 2],
  ]
  for (const [cx, cy, start] of corners) {
    ctx.beginPath()
    ctx.arc(cx, cy, 20, start, start + Math.PI / 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawToken(ctx, player, cx, cy, r, squad, opts) {
  const ring = ringColor(squad)
  const photo = opts.photos.get(player.id)

  ctx.save()
  // soft shadow under the token
  ctx.beginPath()
  ctx.arc(cx, cy + 3, r, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.closePath()
  ctx.fillStyle = 'rgba(250,247,242,0.94)'
  ctx.fill()
  if (photo) {
    ctx.save()
    ctx.clip()
    drawImageCover(ctx, photo, cx, cy, r)
    ctx.restore()
  } else {
    ctx.fillStyle = INK
    ctx.font = '400 ' + Math.round(r * 0.92) + 'px Anton, Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(player.number ?? ''), cx, cy + r * 0.06)
  }

  // ring
  ctx.beginPath()
  ctx.arc(cx, cy, r + 2.5, 0, Math.PI * 2)
  ctx.strokeStyle = ring
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(20,19,26,0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // number badge (only when a photo hides the number)
  if (photo) {
  const bx = cx + r * 0.74
  const by = cy + r * 0.74
  ctx.beginPath()
  ctx.arc(bx, by, 17, 0, Math.PI * 2)
  ctx.fillStyle = INK
  ctx.fill()
  ctx.strokeStyle = PAPER
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = PAPER
  ctx.font = '400 21px Anton, Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(player.number ?? ''), bx, by + 1)
  }

  // name plate
  const label = (player.name || '').trim() || player.position
  ctx.font = '700 23px Almarai, Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const tw = ctx.measureText(label).width
  const pw = Math.min(tw + 28, 150)
  const ph = 34
  const py = cy + r + 12
  ctx.fillStyle = 'rgba(250,247,242,0.95)'
  roundRect(ctx, cx - pw / 2, py, pw, ph, 4)
  ctx.fill()
  ctx.fillStyle = INK
  ctx.fillText(fitText(ctx, label, pw - 18), cx, py + ph / 2 + 1)
  ctx.restore()
}

export async function renderPoster(squad, { lang = 'ar', scale = 2 } = {}) {
  await ensureFonts()
  const photos = await preparePhotos(squad)
  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = H * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)

  // paper + grain
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)

  const primary = squad.primary || '#e4322b'
  const accent = squad.accent || '#f7c948'

  // halftone dots in the corners
  ctx.save()
  ctx.fillStyle = 'rgba(20,19,26,0.10)'
  for (let gx = 0; gx < 26; gx++) {
    for (let gy = 0; gy < 12; gy++) {
      const dx = 60 + gx * 16
      const dy = 1195 + gy * 16
      if (dx < 300 || dx > 800) {
        ctx.beginPath()
        ctx.arc(dx, dy, 1.6, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.restore()

  // ---- header ----
  const badgeR = 44
  const badgeCx = W - 64 - badgeR
  const badgeCy = 92
  ctx.beginPath()
  ctx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2)
  ctx.fillStyle = primary
  ctx.fill()
  ctx.beginPath()
  ctx.arc(badgeCx, badgeCy, badgeR - 7, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(250,247,242,0.75)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = PAPER
  ctx.font = '400 30px Anton, Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(shortLabel(squad, lang).slice(0, 3), badgeCx, badgeCy + 2)

  const textRight = badgeCx - badgeR - 24
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = INK
  ctx.font = '800 44px Almarai, Arial'
  ctx.fillText(fitText(ctx, teamLabel(squad, lang), 560), textRight, 92)

  ctx.font = '700 20px Almarai, Arial'
  ctx.fillStyle = MUTED
  const meta = `${lang === 'ar' ? 'الخطة' : 'FORMATION'} ${squad.formation}   ·   ${squad.players.length} ${lang === 'ar' ? 'لاعب' : 'players'}   ·   ${dateLabel(lang)}`
  ctx.fillText(meta, textRight, 130)

  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = '400 46px Anton, Arial'
  ctx.fillText('XI', 64, 96)
  ctx.font = '700 15px Almarai, Arial'
  ctx.fillStyle = MUTED
  ctx.fillText(lang === 'ar' ? 'باني تشكيلة المباراة' : 'MATCHDAY BUILDER', 64, 122)

  // divider with a primary tab on the right
  ctx.fillStyle = 'rgba(20,19,26,0.14)'
  ctx.fillRect(64, 156, W - 128, 2)
  ctx.fillStyle = primary
  ctx.fillRect(W - 64 - 120, 154, 120, 6)
  ctx.fillStyle = accent
  ctx.fillRect(W - 64 - 120, 162, 74, 3)

  // ---- pitch ----
  const pitchW = 742
  const pitchH = 1096
  const pitchX = (W - pitchW) / 2
  const pitchY = 184
  drawPitch(ctx, pitchX, pitchY, pitchW, pitchH)

  // rotated margin notes
  ctx.save()
  ctx.fillStyle = 'rgba(20,19,26,0.4)'
  ctx.font = '700 13px Almarai, Arial'
  ctx.translate(56, pitchY + pitchH / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.textAlign = 'center'
  const side = lang === 'ar' ? 'التشكيلة · ملعب المباراة' : 'MATCHDAY · TEAM SHEET'
  ctx.fillText(side, 0, 0)
  ctx.restore()

  ctx.save()
  ctx.fillStyle = 'rgba(20,19,26,0.4)'
  ctx.font = '700 13px Almarai, Arial'
  ctx.translate(W - 56, pitchY + pitchH / 2)
  ctx.rotate(Math.PI / 2)
  ctx.textAlign = 'center'
  ctx.fillText(`${squad.formation} · MATCHDAY`, 0, 0)
  ctx.restore()

  // tokens
  const r = 42
  squad.players.forEach((p) => {
    const cx = pitchX + (p.x / 100) * pitchW
    const cy = pitchY + (1 - p.y / 100) * pitchH
    drawToken(ctx, p, cx, cy, r, squad, { photos })
  })

  // ---- footer ----
  ctx.fillStyle = 'rgba(20,19,26,0.14)'
  ctx.fillRect(64, H - 84, W - 128, 2)

  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = '400 26px Anton, Arial'
  ctx.fillText(shortLabel(squad, lang).slice(0, 3), 64, H - 40)
  ctx.fillStyle = MUTED
  ctx.font = '700 14px Almarai, Arial'
  ctx.fillText(lang === 'ar' ? 'التشكيلة' : 'LINEUP', 64 + ctx.measureText(shortLabel(squad, lang)).width + 26, H - 42)

  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = MUTED
  ctx.font = '700 16px Almarai, Arial'
  ctx.fillText(fitText(ctx, teamLabel(squad, lang), 460), W - 64, H - 40)

  return canvas
}

export async function renderSquadList(squad, { lang = 'ar', scale = 2 } = {}) {
  await ensureFonts()
  const photos = await preparePhotos(squad)
  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = H * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)

  const primary = squad.primary || '#e4322b'
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)

  // ink header
  const headH = 232
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, headH)
  ctx.fillStyle = primary
  ctx.fillRect(0, headH - 8, W, 8)

  const badgeR = 42
  const bcx = W - 84 - badgeR
  const bcy = 118
  ctx.beginPath()
  ctx.arc(bcx, bcy, badgeR, 0, Math.PI * 2)
  ctx.fillStyle = primary
  ctx.fill()
  ctx.beginPath()
  ctx.arc(bcx, bcy, badgeR - 7, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(250,247,242,0.55)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = PAPER
  ctx.font = '400 30px Anton, Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(shortLabel(squad, lang).slice(0, 3), bcx, bcy + 2)

  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = PAPER
  ctx.font = '800 44px Almarai, Arial'
  ctx.fillText(fitText(ctx, teamLabel(squad, lang), 640), bcx - badgeR - 26, 124)

  ctx.font = '700 18px Almarai, Arial'
  ctx.fillStyle = 'rgba(250,247,242,0.62)'
  const head = `${lang === 'ar' ? 'قائمة الفريق' : 'SQUAD LIST'}   ·   ${squad.formation}   ·   ${squad.players.length} ${lang === 'ar' ? 'لاعب' : 'players'}`
  ctx.fillText(head, bcx - badgeR - 26, 166)

  // label row
  const rowTop = 296
  const rowH = 84
  const rightX = W - 84
  const leftX = 84
  const innerW = W - 96

  ctx.font = '700 15px Almarai, Arial'
  ctx.fillStyle = MUTED
  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  ctx.fillText(lang === 'ar' ? 'الرقم' : 'NO.', rightX - 52, rowTop - 22)
  ctx.textAlign = 'right'
  ctx.fillText(lang === 'ar' ? 'الاسم' : 'NAME', rightX - 150, rowTop - 22)
  ctx.textAlign = 'left'
  ctx.fillText(lang === 'ar' ? 'المركز' : 'POSITION', leftX, rowTop - 22)

  squad.players.forEach((p, i) => {
    const y0 = rowTop + i * rowH
    const cy = y0 + rowH / 2
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(20,19,26,0.045)'
      ctx.fillRect(48, y0, innerW, rowH)
    }
    ctx.fillStyle = 'rgba(20,19,26,0.1)'
    ctx.fillRect(48, y0, innerW, 1)

    // number
    ctx.direction = 'ltr'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = primary
    ctx.font = '400 40px Anton, Arial'
    ctx.fillText(String(p.number ?? '').padStart(2, '0'), rightX, cy + 14)

    // avatar
    const ax = rightX - 112
    ctx.save()
    ctx.beginPath()
    ctx.arc(ax, cy, 28, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = '#ebe5da'
    ctx.fillRect(ax - 28, cy - 28, 56, 56)
    const img = photos.get(p.id)
    if (img) drawImageCover(ctx, img, ax, cy, 28)
    ctx.restore()
    if (!img && p.name.trim()) {
      ctx.fillStyle = 'rgba(20,19,26,0.45)'
      ctx.font = '700 18px Almarai, Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(initialsOf(p.name), ax, cy + 1)
    }
    ctx.beginPath()
    ctx.arc(ax, cy, 28, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(20,19,26,0.14)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // name
    const nameRight = ax - 50
    ctx.direction = 'rtl'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = p.name.trim() ? INK : 'rgba(20,19,26,0.32)'
    ctx.font = '700 30px Almarai, Arial'
    const nm = p.name.trim() || (lang === 'ar' ? 'مكان فاضي' : 'empty slot')
    ctx.fillText(fitText(ctx, nm, nameRight - (leftX + 210)), nameRight, cy + 11)

    // position: code then its name
    ctx.direction = 'ltr'
    ctx.textAlign = 'left'
    ctx.fillStyle = INK
    ctx.font = '400 26px Anton, Arial'
    ctx.fillText(p.position, leftX, cy + 9)
    const codeW = ctx.measureText(p.position).width
    ctx.direction = 'rtl'
    ctx.fillStyle = MUTED
    ctx.font = '700 17px Almarai, Arial'
    const pname = (POSITION_NAMES[p.position] || {})[lang] || ''
    ctx.fillText(pname, leftX + codeW + 14, cy + 8)
  })

  ctx.fillStyle = 'rgba(20,19,26,0.1)'
  ctx.fillRect(48, rowTop + squad.players.length * rowH, innerW, 1)

  // footer
  ctx.fillStyle = 'rgba(20,19,26,0.14)'
  ctx.fillRect(64, H - 78, W - 128, 2)
  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = '400 24px Anton, Arial'
  ctx.fillText('XI', 64, H - 36)
  ctx.fillStyle = MUTED
  ctx.font = '700 14px Almarai, Arial'
  ctx.fillText(lang === 'ar' ? 'التشكيلة · باني تشكيلة المباراة' : 'LINEUP · MATCHDAY BUILDER', 106, H - 38)

  return canvas
}

export function slug(text, fallback = 'lineup') {
  const s = (text || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 40)
  return s || fallback
}

export function downloadCanvas(canvas, filename) {
  const url = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // hook for the automated browser check
  window.__xiLastExport = { filename, dataURL: url, width: canvas.width, height: canvas.height }
  return url
}
