import { FORMATIONS, slotDefaults } from './formations.js'

const KEY = 'xi.matchday.v1'

export const uid = () => Math.random().toString(36).slice(2, 9)

const PALETTE = [
  { primary: '#e4322b', accent: '#f7c948' },
  { primary: '#1f3fb1', accent: '#f4f1e8' },
  { primary: '#0f7a4a', accent: '#f4f1e8' },
  { primary: '#14131a', accent: '#e4322b' },
  { primary: '#f2a71b', accent: '#14131a' },
  { primary: '#7b2d8e', accent: '#f4f1e8' },
]

export const COLOR_PRESETS = PALETTE

export function emptyPlayers(formation) {
  return slotDefaults(formation).map((slot, i) => ({
    id: slot.id,
    name: '',
    number: i + 1,
    position: slot.code,
    photo: null,
    x: slot.x,
    y: slot.y,
  }))
}

export function newSquad(formation = '4-3-3', overrides = {}) {
  const id = uid()
  return {
    id,
    name: '',
    short: '',
    primary: '#e4322b',
    accent: '#f7c948',
    formation,
    players: emptyPlayers(formation),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  }
}

// Keep the eleven players when the formation changes, but give them the new
// default spots and codes so the shape always looks right.
export function applyFormation(squad, formation) {
  const slots = slotDefaults(formation)
  const players = slots.map((slot, i) => {
    const prev = squad.players[i] || {}
    return {
      ...prev,
      id: slot.id,
      position: slot.code,
      x: slot.x,
      y: slot.y,
      number: prev.number ?? i + 1,
      name: prev.name || '',
      photo: prev.photo || null,
    }
  })
  return { ...squad, formation, players, updatedAt: Date.now() }
}

export function resetPositions(squad) {
  const slots = slotDefaults(squad.formation)
  return {
    ...squad,
    players: squad.players.map((p, i) => ({ ...p, x: slots[i].x, y: slots[i].y })),
    updatedAt: Date.now(),
  }
}

export function filledCount(squad) {
  return squad.players.filter((p) => p.name.trim() || p.photo).length
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.squads) || !parsed.squads.length) return null
    // basic shape repair
    parsed.squads = parsed.squads.map((s) => {
      const formation = FORMATIONS[s.formation] ? s.formation : '4-3-3'
      const players = (s.players || []).slice(0, 11)
      while (players.length < 11) players.push(emptyPlayers(formation)[players.length])
      return { ...newSquad(formation), ...s, formation, players }
    })
    if (!parsed.squads.some((s) => s.id === parsed.activeId)) parsed.activeId = parsed.squads[0].id
    return parsed
  } catch {
    return null
  }
}

let saveTimer = null
export function saveState(state, onDone, onError) {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      if (onDone) onDone()
    } catch (err) {
      console.warn('save failed', err)
      if (onError) onError(err)
    }
  }, 260)
}

export const SAMPLE_NAMES = {
  ar: ['كريم', 'أحمد', 'مصطفى', 'زياد', 'حسن', 'محمود', 'عمر', 'سيف', 'طه', 'يوسف', 'إبراهيم'],
  en: ['Karim', 'Ahmed', 'Mostafa', 'Ziad', 'Hassan', 'Mahmoud', 'Omar', 'Seif', 'Taha', 'Youssef', 'Ibrahim'],
}

export function fillSampleNames(squad, lang) {
  const names = SAMPLE_NAMES[lang] || SAMPLE_NAMES.ar
  return {
    ...squad,
    players: squad.players.map((p, i) => ({ ...p, name: p.name || names[i] })),
    updatedAt: Date.now(),
  }
}
