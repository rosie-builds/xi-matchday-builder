import { useEffect, useRef, useState } from 'react'
import { POSITION_CODES, POSITION_NAMES } from '../lib/formations.js'
import CropModal from './CropModal.jsx'

export default function PlayerEditor({ player, index, total, onChange, onClose, onNext, onPrev, onClear, t, lang }) {
  const [pendingSrc, setPendingSrc] = useState(null)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const nameRef = useRef(null)

  useEffect(() => {
    const id = setTimeout(() => nameRef.current?.focus(), 120)
    return () => clearTimeout(id)
  }, [player.id])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function pickFile(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError(t('errPhoto'))
      return
    }
    setError('')
    const reader = new FileReader()
    reader.onload = () => setPendingSrc(String(reader.result))
    reader.readAsDataURL(file)
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet player-sheet" data-testid="player-editor">
        <div className="sheet-head">
          <div>
            <span className="eyebrow">
              {t('player')} {index + 1} / {total}
            </span>
            <h3>{player.name.trim() || t('emptySlot')}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('cancel')}>
            ✕
          </button>
        </div>

        <div className="editor-body">
          <div className="photo-col">
            <div className="photo-preview" data-testid="photo-preview">
              {player.photo ? (
                <img src={player.photo} alt="" />
              ) : (
                <span className="photo-num">{player.number}</span>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickFile} data-testid="photo-input" />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
              {player.photo ? t('changePhoto') : t('uploadPhoto')}
            </button>
            {player.photo && (
              <div className="photo-actions">
                <button type="button" className="link-btn" onClick={() => setPendingSrc(player.photo)}>
                  {t('crop')}
                </button>
                <button type="button" className="link-btn" onClick={() => onChange({ photo: null })}>
                  {t('removePhoto')}
                </button>
              </div>
            )}
            {error && <p className="error small">{error}</p>}
          </div>

          <div className="fields-col">
            <label className="field">
              <span>{t('name')}</span>
              <input
                ref={nameRef}
                type="text"
                value={player.name}
                placeholder={t('namePh')}
                onChange={(e) => onChange({ name: e.target.value })}
                data-testid="player-name"
                maxLength={22}
              />
            </label>

            <div className="field-row">
              <label className="field">
                <span>{t('number')}</span>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={player.number}
                  onChange={(e) => {
                    const v = Math.max(0, Math.min(99, Number(e.target.value) || 0))
                    onChange({ number: v })
                  }}
                  data-testid="player-number"
                />
              </label>
              <label className="field">
                <span>{t('position')}</span>
                <select
                  value={player.position}
                  onChange={(e) => onChange({ position: e.target.value })}
                  data-testid="player-position"
                >
                  {POSITION_CODES.map((code) => (
                    <option key={code} value={code}>
                      {code} — {POSITION_NAMES[code][lang]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>

        <div className="sheet-foot">
          <div className="nav-group">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onPrev}>
              {t('prev')}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onNext}>
              {t('next')}
            </button>
          </div>
          <div className="nav-group">
            <button type="button" className="link-btn danger" onClick={onClear} data-testid="clear-slot">
              {t('deletePlayer')}
            </button>
            <button type="button" className="btn btn-primary" onClick={onClose} data-testid="editor-done">
              {t('save')}
            </button>
          </div>
        </div>
      </div>

      {pendingSrc && (
        <CropModal
          src={pendingSrc}
          t={t}
          onCancel={() => setPendingSrc(null)}
          onDone={(photo) => {
            onChange({ photo })
            setPendingSrc(null)
          }}
        />
      )}
    </div>
  )
}
