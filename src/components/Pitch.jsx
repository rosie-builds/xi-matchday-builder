import { useRef } from 'react'

function PitchLines() {
  return (
    <svg className="pitch-lines" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
      <rect x="1" y="1" width="98" height="138" />
      <line x1="1" y1="70" x2="99" y2="70" />
      <circle cx="50" cy="70" r="14" />
      <circle cx="50" cy="70" r="0.8" className="solid" />
      <rect x="22" y="1" width="56" height="20" />
      <rect x="35" y="1" width="30" height="7" />
      <circle cx="50" cy="15" r="0.7" className="solid" />
      <path d="M37 21 A 15 15 0 0 0 63 21" />
      <rect x="22" y="119" width="56" height="20" />
      <rect x="35" y="132" width="30" height="7" />
      <circle cx="50" cy="125" r="0.7" className="solid" />
      <path d="M37 119 A 15 15 0 0 1 63 119" />
      <path d="M1 5 A 5 5 0 0 0 6 1" />
      <path d="M99 5 A 5 5 0 0 1 94 1" />
      <path d="M1 135 A 5 5 0 0 1 6 139" />
      <path d="M99 135 A 5 5 0 0 0 94 139" />
    </svg>
  )
}

export default function Pitch({ squad, selectedId, onSelect, onMove, onOpen, t }) {
  const ref = useRef(null)
  const drag = useRef(null)

  function handlePointerDown(e, player) {
    if (e.button !== undefined && e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    drag.current = { id: player.id, sx: e.clientX, sy: e.clientY, moved: false }
    onSelect(player.id)
  }

  function handlePointerMove(e) {
    const d = drag.current
    if (!d || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 2) d.moved = true
    let x = ((e.clientX - rect.left) / rect.width) * 100
    let y = 100 - ((e.clientY - rect.top) / rect.height) * 100
    x = Math.min(96, Math.max(4, x))
    y = Math.min(96, Math.max(3, y))
    onMove(d.id, x, y)
  }

  function handlePointerUp() {
    const d = drag.current
    drag.current = null
    if (d && !d.moved) onOpen(d.id)
  }

  function handleKeyDown(e, player) {
    const step = e.shiftKey ? 4 : 1
    const map = {
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
    }
    const delta = map[e.key]
    if (!delta) return
    e.preventDefault()
    onSelect(player.id)
    onMove(
      player.id,
      Math.min(96, Math.max(4, player.x + delta[0])),
      Math.min(96, Math.max(3, player.y + delta[1])),
    )
  }

  return (
    <div className="pitch-wrap">
      <div
        className="pitch"
        ref={ref}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        data-testid="pitch"
      >
        <PitchLines />
        {squad.players.map((p) => {
          const empty = !p.name.trim() && !p.photo
          return (
            <button
              type="button"
              key={p.id}
              className={
                'token' +
                (selectedId === p.id ? ' is-selected' : '') +
                (empty ? ' is-empty' : '') +
                (p.photo ? ' has-photo' : '')
              }
              style={{ left: `${p.x}%`, top: `${100 - p.y}%` }}
              onPointerDown={(e) => handlePointerDown(e, p)}
              onKeyDown={(e) => handleKeyDown(e, p)}
              data-testid={`token-${p.id}`}
              aria-label={`${p.position} ${p.name || t('emptySlot')}`}
              title={p.name || t('emptySlot')}
            >
              <span className="token-disc">
                {p.photo ? (
                  <img src={p.photo} alt="" draggable="false" />
                ) : (
                  <span className="token-num">{p.number}</span>
                )}
                {p.photo && <span className="token-badge">{p.number}</span>}
              </span>
              <span className="token-label">
                {p.name.trim() || <em>{empty ? p.position : p.position}</em>}
              </span>
            </button>
          )
        })}
      </div>
      <p className="pitch-hint">{t('dragHint')}</p>
    </div>
  )
}
