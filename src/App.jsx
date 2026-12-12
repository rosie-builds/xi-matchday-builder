import { useEffect, useMemo, useRef, useState } from 'react'
import Pitch from './components/Pitch.jsx'
import PlayerEditor from './components/PlayerEditor.jsx'
import PosterPreview from './components/PosterPreview.jsx'
import { FormationCard, SquadBar, SquadListCard, TeamCard } from './components/Sidebar.jsx'
import { makeT } from './lib/i18n.js'
import {
  applyFormation,
  emptyPlayers,
  fillSampleNames,
  loadState,
  newSquad,
  resetPositions,
  saveState,
  uid,
} from './lib/store.js'
import { downloadCanvas, renderPoster, renderSquadList, slug } from './lib/export.js'

function initState() {
  const loaded = loadState()
  if (loaded) return loaded
  const first = newSquad()
  return { squads: [first], activeId: first.id }
}

function initials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'XI'
  if (parts.length === 1) return parts[0].slice(0, 2)
  return parts[0][0] + parts[1][0]
}

export default function App() {
  const [data, setData] = useState(initState)
  const [lang, setLang] = useState(() => localStorage.getItem('xi.lang') || 'ar')
  const [selectedId, setSelectedId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const toastTimer = useRef(null)

  const t = useMemo(() => makeT(lang), [lang])
  const squad = data.squads.find((s) => s.id === data.activeId) || data.squads[0]

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    localStorage.setItem('xi.lang', lang)
  }, [lang])

  useEffect(() => {
    setDirty(true)
    saveState(
      data,
      () => {
        setDirty(false)
        setSaveError(false)
      },
      () => setSaveError(true),
    )
  }, [data])

  function flash(msg) {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2600)
  }

  function updateSquad(patch) {
    setData((d) => ({
      ...d,
      squads: d.squads.map((s) => (s.id === squad.id ? { ...s, ...patch, updatedAt: Date.now() } : s)),
    }))
  }

  function updatePlayer(playerId, patch) {
    setData((d) => ({
      ...d,
      squads: d.squads.map((s) =>
        s.id === squad.id
          ? {
              ...s,
              updatedAt: Date.now(),
              players: s.players.map((p) => (p.id === playerId ? { ...p, ...patch } : p)),
            }
          : s,
      ),
    }))
  }

  function changeFormation(formation) {
    setData((d) => ({
      ...d,
      squads: d.squads.map((s) => (s.id === squad.id ? applyFormation(s, formation) : s)),
    }))
  }

  function addSquad() {
    const next = newSquad('4-3-3')
    setData((d) => ({ squads: [...d.squads, next], activeId: next.id }))
    setSelectedId(null)
  }

  function duplicateSquad() {
    const copy = {
      ...squad,
      id: uid(),
      name: squad.name ? `${squad.name} 2` : '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      players: squad.players.map((p) => ({ ...p })),
    }
    setData((d) => ({ squads: [...d.squads, copy], activeId: copy.id }))
  }

  function deleteSquad() {
    if (data.squads.length < 2) return
    if (!window.confirm(t('deleteConfirm'))) return
    const rest = data.squads.filter((s) => s.id !== squad.id)
    setData({ squads: rest, activeId: rest[0].id })
  }

  function clearSlot(playerId) {
    const slot = squad.players.find((p) => p.id === playerId)
    updatePlayer(playerId, { name: '', photo: null, number: slot.number })
    setEditingId(null)
  }

  const editing = squad.players.find((p) => p.id === editingId) || null
  const editingIndex = editing ? squad.players.findIndex((p) => p.id === editing.id) : -1

  function step(delta) {
    const next = (editingIndex + delta + squad.players.length) % squad.players.length
    setEditingId(squad.players[next].id)
    setSelectedId(squad.players[next].id)
  }

  async function exportImage(kind) {
    if (busy) return
    setBusy(kind)
    try {
      const canvas =
        kind === 'poster'
          ? await renderPoster(squad, { lang })
          : await renderSquadList(squad, { lang })
      const name = `${slug(squad.name, 'lineup')}-${kind === 'poster' ? 'matchday' : 'squad'}.png`
      downloadCanvas(canvas, name)
      flash(kind === 'poster' ? t('exported') : t('toastExportList'))
    } catch (err) {
      console.error(err)
      flash('تعذر التصدير')
    } finally {
      setBusy(null)
    }
  }

  const filled = squad.players.filter((p) => p.name.trim() || p.photo).length
  const badge = squad.short.trim() || initials(squad.name)

  return (
    <div className="app" style={{ '--team-primary': squad.primary, '--team-accent': squad.accent }}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">XI</span>
          <span className="brand-text">
            <strong>{t('appName')}</strong>
            <em>{t('tagline')}</em>
          </span>
        </div>

        <div className="topbar-actions">
          <span className={'save-chip' + (dirty ? ' is-dirty' : '')}>{dirty ? t('saving') : t('saved')}</span>
          <button type="button" className="lang-btn" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>
            {t('language')}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => exportImage('list')}
            disabled={!!busy}
            data-testid="export-list"
          >
            {busy === 'list' ? t('exporting') : t('exportList')}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => exportImage('poster')}
            disabled={!!busy}
            data-testid="export-poster"
          >
            {busy === 'poster' ? t('exporting') : t('exportPoster')}
          </button>
        </div>
      </header>

      {saveError && <div className="banner" role="alert">{t('storageFull')}</div>}

      <main className="layout">
        <section className="stage">
          <div className="stage-head">
            <div className="stage-team">
              <span className="badge">{badge.slice(0, 3)}</span>
              <div>
                <h1>{squad.name.trim() || t('untitled')}</h1>
                <p className="stage-meta">
                  <span className="tag">{squad.formation}</span>
                  <span>
                    {filled}/11 {t('count')}
                  </span>
                </p>
              </div>
            </div>
            <span className="stage-kicker">
              {lang === 'ar' ? 'ملعب المباراة' : 'MATCHDAY PITCH'}
            </span>
          </div>

          <div className="stage-grid">
            <Pitch
              squad={squad}
              selectedId={selectedId}
              t={t}
              onSelect={setSelectedId}
              onMove={(id, x, y) => updatePlayer(id, { x, y })}
              onOpen={(id) => {
                setSelectedId(id)
                setEditingId(id)
              }}
            />
            <SquadListCard
              squad={squad}
              selectedId={selectedId}
              lang={lang}
              t={t}
              onSelect={(id) => {
                setSelectedId(id)
                setEditingId(id)
              }}
              onQuickFill={() => updateSquad({ players: fillSampleNames(squad, lang).players })}
              onReset={() => updateSquad(resetPositions(squad))}
            />
          </div>
        </section>

        <aside className="side">
          <SquadBar
            squads={data.squads}
            activeId={squad.id}
            onSelect={(id) => {
              setData((d) => ({ ...d, activeId: id }))
              setSelectedId(null)
            }}
            onNew={addSquad}
            onDuplicate={duplicateSquad}
            onDelete={deleteSquad}
            t={t}
          />
          <TeamCard squad={squad} onChange={updateSquad} t={t} />
          <FormationCard squad={squad} onChange={changeFormation} t={t} />
          <PosterPreview squad={squad} lang={lang} t={t} busy={busy} onExport={() => exportImage('poster')} />
        </aside>
      </main>

      <footer className="foot">
        <span>{lang === 'ar' ? 'بيتحفظ محليًا على جهازك' : 'Saved locally on your device'}</span>
        <span className="dot">·</span>
        <span>{lang === 'ar' ? 'تصدير PNG عالي الجودة' : 'High-quality PNG export'}</span>
      </footer>

      {editing && (
        <PlayerEditor
          player={editing}
          index={editingIndex}
          total={squad.players.length}
          t={t}
          lang={lang}
          onChange={(patch) => updatePlayer(editing.id, patch)}
          onClose={() => setEditingId(null)}
          onNext={() => step(1)}
          onPrev={() => step(-1)}
          onClear={() => clearSlot(editing.id)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
