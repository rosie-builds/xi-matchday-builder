// Formation presets. Coordinates are normalised on the pitch:
// x: 0 (left touchline) -> 100 (right touchline)
// y: 0 (own goal line) -> 100 (opponent goal line)
export const FORMATIONS = {
  '4-3-3': [
    { code: 'GK', x: 50, y: 7 },
    { code: 'LB', x: 15, y: 26 }, { code: 'CB', x: 38, y: 22 }, { code: 'CB', x: 62, y: 22 }, { code: 'RB', x: 85, y: 26 },
    { code: 'CM', x: 30, y: 47 }, { code: 'CM', x: 50, y: 43 }, { code: 'CM', x: 70, y: 47 },
    { code: 'LW', x: 18, y: 71 }, { code: 'ST', x: 50, y: 78 }, { code: 'RW', x: 82, y: 71 },
  ],
  '4-4-2': [
    { code: 'GK', x: 50, y: 7 },
    { code: 'LB', x: 14, y: 25 }, { code: 'CB', x: 37, y: 21 }, { code: 'CB', x: 63, y: 21 }, { code: 'RB', x: 86, y: 25 },
    { code: 'LM', x: 14, y: 50 }, { code: 'CM', x: 39, y: 46 }, { code: 'CM', x: 61, y: 46 }, { code: 'RM', x: 86, y: 50 },
    { code: 'ST', x: 38, y: 76 }, { code: 'ST', x: 62, y: 76 },
  ],
  '3-5-2': [
    { code: 'GK', x: 50, y: 7 },
    { code: 'CB', x: 26, y: 22 }, { code: 'CB', x: 50, y: 20 }, { code: 'CB', x: 74, y: 22 },
    { code: 'LWB', x: 10, y: 48 }, { code: 'CM', x: 32, y: 45 }, { code: 'CM', x: 50, y: 41 }, { code: 'CM', x: 68, y: 45 }, { code: 'RWB', x: 90, y: 48 },
    { code: 'ST', x: 38, y: 76 }, { code: 'ST', x: 62, y: 76 },
  ],
  '4-2-3-1': [
    { code: 'GK', x: 50, y: 7 },
    { code: 'LB', x: 14, y: 25 }, { code: 'CB', x: 37, y: 21 }, { code: 'CB', x: 63, y: 21 }, { code: 'RB', x: 86, y: 25 },
    { code: 'CDM', x: 37, y: 40 }, { code: 'CDM', x: 63, y: 40 },
    { code: 'LM', x: 15, y: 62 }, { code: 'CAM', x: 50, y: 60 }, { code: 'RM', x: 85, y: 62 },
    { code: 'ST', x: 50, y: 80 },
  ],
  '4-1-4-1': [
    { code: 'GK', x: 50, y: 7 },
    { code: 'LB', x: 14, y: 25 }, { code: 'CB', x: 37, y: 21 }, { code: 'CB', x: 63, y: 21 }, { code: 'RB', x: 86, y: 25 },
    { code: 'CDM', x: 50, y: 37 },
    { code: 'LM', x: 14, y: 58 }, { code: 'CM', x: 37, y: 56 }, { code: 'CM', x: 63, y: 56 }, { code: 'RM', x: 86, y: 58 },
    { code: 'ST', x: 50, y: 78 },
  ],
  '5-3-2': [
    { code: 'GK', x: 50, y: 7 },
    { code: 'LWB', x: 8, y: 34 }, { code: 'CB', x: 29, y: 21 }, { code: 'CB', x: 50, y: 19 }, { code: 'CB', x: 71, y: 21 }, { code: 'RWB', x: 92, y: 34 },
    { code: 'CM', x: 30, y: 50 }, { code: 'CM', x: 50, y: 47 }, { code: 'CM', x: 70, y: 50 },
    { code: 'ST', x: 38, y: 76 }, { code: 'ST', x: 62, y: 76 },
  ],
  '3-4-3': [
    { code: 'GK', x: 50, y: 7 },
    { code: 'CB', x: 26, y: 22 }, { code: 'CB', x: 50, y: 20 }, { code: 'CB', x: 74, y: 22 },
    { code: 'LM', x: 12, y: 50 }, { code: 'CM', x: 38, y: 46 }, { code: 'CM', x: 62, y: 46 }, { code: 'RM', x: 88, y: 50 },
    { code: 'LW', x: 20, y: 74 }, { code: 'ST', x: 50, y: 80 }, { code: 'RW', x: 80, y: 74 },
  ],
}

export const FORMATION_NAMES = Object.keys(FORMATIONS)

export const POSITION_CODES = [
  'GK', 'LB', 'CB', 'RB', 'LWB', 'RWB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'CF', 'ST',
]

export const POSITION_NAMES = {
  GK: { ar: 'حارس مرمى', en: 'Goalkeeper' },
  LB: { ar: 'ظهير أيسر', en: 'Left back' },
  CB: { ar: 'قلب دفاع', en: 'Centre back' },
  RB: { ar: 'ظهير أيمن', en: 'Right back' },
  LWB: { ar: 'جناح أيسر دفاع', en: 'Left wing-back' },
  RWB: { ar: 'جناح أيمن دفاع', en: 'Right wing-back' },
  CDM: { ar: 'وسط مدافع', en: 'Defensive mid' },
  CM: { ar: 'وسط ملعب', en: 'Central mid' },
  CAM: { ar: 'صانع ألعاب', en: 'Attacking mid' },
  LM: { ar: 'وسط أيسر', en: 'Left mid' },
  RM: { ar: 'وسط أيمن', en: 'Right mid' },
  LW: { ar: 'جناح أيسر', en: 'Left wing' },
  RW: { ar: 'جناح أيمن', en: 'Right wing' },
  CF: { ar: 'مهاجم ثانٍ', en: 'Second striker' },
  ST: { ar: 'مهاجم', en: 'Striker' },
}

export function slotDefaults(formation) {
  return (FORMATIONS[formation] || FORMATIONS['4-3-3']).map((s, i) => ({
    ...s,
    id: `p${i}`,
  }))
}
