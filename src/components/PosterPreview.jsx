import { useEffect, useRef } from 'react'
import { renderPoster } from '../lib/export.js'

// Live thumbnail of the exact PNG the export button produces.
export default function PosterPreview({ squad, lang, t, busy, onExport }) {
  const ref = useRef(null)

  useEffect(() => {
    let alive = true
    const id = setTimeout(async () => {
      try {
        const canvas = await renderPoster(squad, { lang, scale: 0.4 })
        if (!alive || !ref.current) return
        ref.current.width = canvas.width
        ref.current.height = canvas.height
        ref.current.getContext('2d').drawImage(canvas, 0, 0)
      } catch (err) {
        console.warn('preview failed', err)
      }
    }, 240)
    return () => {
      alive = false
      clearTimeout(id)
    }
  }, [squad, lang])

  return (
    <div className="card preview-card">
      <div className="card-head">
        <h2 className="card-title">{t('preview')}</h2>
        <span className="count-chip">PNG</span>
      </div>
      <canvas ref={ref} className="poster-preview" width="432" height="540" />
      <button type="button" className="btn btn-primary btn-block" onClick={onExport} disabled={!!busy}>
        {busy === 'poster' ? t('exporting') : t('exportPoster')}
      </button>
    </div>
  )
}
