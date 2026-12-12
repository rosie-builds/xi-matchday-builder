import { FORMATIONS, FORMATION_NAMES, POSITION_NAMES } from '../lib/formations.js'
import { COLOR_PRESETS } from '../lib/store.js'

function initialsOf(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return ''
  if (parts.length === 1) return parts[0].slice(0, 2)
  return parts[0][0] + parts[1][0]
}

function MiniFormation({ formation }) {
  const slots = FORMATIONS[formation]
  return (
    <svg viewBox="0 0 40 56" className="mini-pitch" aria-hidden="true">
      <rect x="0.6" y="0.6" width="38.8" height="54.8" />
      <line x1="0.6" y1="28" x2="39.4" y2="28" />
      <circle cx="20" cy="28" r="6" />
      {slots.map((s, i) => (
        <circle key={i} cx={2 + (s.x / 100) * 36} cy={54 - (s.y / 100) * 52} r="2.1" className="dot" />
      ))}
    </svg>
  )
}

export function SquadBar({ squads, activeId, onSelect, onNew, onDuplicate, onDelete, t }) {
  return (
    <div className="card squad-bar">
      <label className="field">
        <span>{t('squads')}</span>
        <select value={activeId} onChange={(e) => onSelect(e.target.value)} data-testid="squad-select">
          {squads.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name.trim() || (s.formation + ' · ' + s.players.filter((p) => p.name).length + '/11')}
            </option>
          ))}
        </select>
      </label>
      <div className="bar-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onNew} data-testid="new-squad">
          + {t('newSquad')}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDuplicate}>
          {t('duplicate')}
        </button>
        <button type="button" className="btn btn-ghost btn-sm danger" onClick={onDelete} disabled={squads.length < 2}>
          {t('deleteSquad')}
        </button>
      </div>
    </div>
  )
}

export function TeamCard({ squad, onChange, t }) {
  return (
    <div className="card">
      <h2 className="card-title">{t('team')}</h2>
      <div className="field-row">
        <label className="field">
          <span>{t('teamName')}</span>
          <input
            type="text"
            value={squad.name}
            placeholder={t('teamNamePh')}
            onChange={(e) => onChange({ name: e.target.value })}
            data-testid="team-name"
            maxLength={28}
          />
        </label>
        <label className="field narrow">
          <span>{t('shortName')}</span>
          <input
            type="text"
            value={squad.short}
            placeholder="NSM"
            onChange={(e) => onChange({ short: e.target.value.toUpperCase().slice(0, 3) })}
            data-testid="team-short"
            maxLength={3}
          />
        </label>
      </div>

      <h3 className="sub-title">{t('colors')}</h3>
      <div className="swatches">
        {COLOR_PRESETS.map((c) => (
          <button
            type="button"
            key={c.primary + c.accent}
            className={'swatch' + (squad.primary === c.primary && squad.accent === c.accent ? ' is-active' : '')}
            style={{ '--sw-primary': c.primary, '--sw-accent': c.accent }}
            onClick={() => onChange({ primary: c.primary, accent: c.accent })}
            aria-label={c.primary}
          >
            <span />
          </button>
        ))}
      </div>
      <div className="field-row">
        <label className="field color-field">
          <span>{t('primary')}</span>
          <input
            type="color"
            value={squad.primary}
            onChange={(e) => onChange({ primary: e.target.value })}
            data-testid="color-primary"
          />
        </label>
        <label className="field color-field">
          <span>{t('accent')}</span>
          <input
            type="color"
            value={squad.accent}
            onChange={(e) => onChange({ accent: e.target.value })}
            data-testid="color-accent"
          />
        </label>
      </div>
    </div>
  )
}

export function FormationCard({ squad, onChange, t }) {
  return (
    <div className="card">
      <h2 className="card-title">{t('formation')}</h2>
      <div className="formation-grid">
        {FORMATION_NAMES.map((f) => (
          <button
            type="button"
            key={f}
            className={'formation-chip' + (squad.formation === f ? ' is-active' : '')}
            onClick={() => onChange(f)}
            data-testid={`formation-${f}`}
          >
            <MiniFormation formation={f} />
            <span>{f}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function SquadListCard({ squad, selectedId, onSelect, onQuickFill, onReset, t, lang }) {
  const filled = squad.players.filter((p) => p.name.trim() || p.photo).length
  return (
    <div className="card squad-list-card">
      <div className="card-head">
        <h2 className="card-title">{t('squadList')}</h2>
        <span className="count-chip">
          {filled}/11 {t('count')}
        </span>
      </div>
      <ul className="squad-list" data-testid="squad-list">
        {squad.players.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              className={'squad-row' + (selectedId === p.id ? ' is-selected' : '') + (p.name ? '' : ' is-empty')}
              onClick={() => onSelect(p.id)}
            >
              <span className="row-num">{String(p.number).padStart(2, '0')}</span>
              <span className="row-avatar">
                {p.photo ? <img src={p.photo} alt="" /> : <i>{initialsOf(p.name)}</i>}
              </span>
              <span className="row-name">{p.name.trim() || t('emptySlot')}</span>
              <span className="row-pos">
                {p.position}
                <em>{POSITION_NAMES[p.position][lang]}</em>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="card-actions">
        <button type="button" className="link-btn" onClick={onQuickFill} title={t('quickFillHint')} data-testid="quick-fill">
          {t('quickFill')}
        </button>
        <button type="button" className="link-btn" onClick={onReset}>
          {t('resetPositions')}
        </button>
      </div>
    </div>
  )
}
