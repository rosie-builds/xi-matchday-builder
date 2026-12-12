import { useEffect, useRef, useState } from 'react'

const PREVIEW = 300
const OUTPUT = 512

// Circular photo crop. Drag to move, slider to zoom, then we re-render the
// same framing at 512x512 for the token and the exported poster.
export default function CropModal({ src, onDone, onCancel, t }) {
  const canvasRef = useRef(null)
  const imgRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef(null)

  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      imgRef.current = img
      setReady(true)
    }
    img.src = src
  }, [src])

  function baseScale() {
    const img = imgRef.current
    if (!img) return 1
    return Math.max(PREVIEW / img.width, PREVIEW / img.height)
  }

  function clampOffset(next, z) {
    const img = imgRef.current
    if (!img) return next
    const s = baseScale() * z
    const maxX = Math.max(0, (img.width * s - PREVIEW) / 2)
    const maxY = Math.max(0, (img.height * s - PREVIEW) / 2)
    return {
      x: Math.min(maxX, Math.max(-maxX, next.x)),
      y: Math.min(maxY, Math.max(-maxY, next.y)),
    }
  }

  useEffect(() => {
    if (!ready || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')
    const dpr = 2
    canvasRef.current.width = PREVIEW * dpr
    canvasRef.current.height = PREVIEW * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, PREVIEW, PREVIEW)
    ctx.save()
    ctx.beginPath()
    ctx.arc(PREVIEW / 2, PREVIEW / 2, PREVIEW / 2, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = '#14131a'
    ctx.fillRect(0, 0, PREVIEW, PREVIEW)
    const img = imgRef.current
    const s = baseScale() * zoom
    const w = img.width * s
    const h = img.height * s
    ctx.drawImage(img, (PREVIEW - w) / 2 + offset.x, (PREVIEW - h) / 2 + offset.y, w, h)
    ctx.restore()
  }, [ready, zoom, offset])

  function onPointerDown(e) {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    drag.current = { sx: e.clientX, sy: e.clientY, ox: offset.x, oy: offset.y }
  }
  function onPointerMove(e) {
    if (!drag.current) return
    const next = {
      x: drag.current.ox + (e.clientX - drag.current.sx),
      y: drag.current.oy + (e.clientY - drag.current.sy),
    }
    setOffset(clampOffset(next, zoom))
  }
  function onPointerUp() {
    drag.current = null
  }

  function commit() {
    const img = imgRef.current
    if (!img) return
    const out = document.createElement('canvas')
    out.width = OUTPUT
    out.height = OUTPUT
    const ctx = out.getContext('2d')
    const s = baseScale() * zoom * (OUTPUT / PREVIEW)
    const w = img.width * s
    const h = img.height * s
    const k = OUTPUT / PREVIEW
    ctx.fillStyle = '#14131a'
    ctx.fillRect(0, 0, OUTPUT, OUTPUT)
    ctx.drawImage(img, (OUTPUT - w) / 2 + offset.x * k, (OUTPUT - h) / 2 + offset.y * k, w, h)
    onDone(out.toDataURL('image/jpeg', 0.82))
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="sheet crop-sheet">
        <h3>{t('crop')}</h3>
        <p className="muted small">{t('cropHint')}</p>
        <div
          className="crop-stage"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <canvas ref={canvasRef} style={{ width: PREVIEW, height: PREVIEW }} />
          <span className="crop-ring" aria-hidden="true" />
        </div>
        <label className="field">
          <span>{t('zoom')}</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(e) => {
              const z = Number(e.target.value)
              setZoom(z)
              setOffset((o) => clampOffset(o, z))
            }}
          />
        </label>
        <div className="row-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {t('cancel')}
          </button>
          <button type="button" className="btn btn-primary" onClick={commit}>
            {t('save')}
          </button>
        </div>
      </div>
    </div>
  )
}
