// src/renderer/src/utils/koppel-filter.ts

import type { KoppelbaarItem } from '@shared/types'

const bedragFormatter = new Intl.NumberFormat('nl-NL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false
})

/** "€ 1.234,50", "1234,5" en "1234.50" → vergelijkbaar met "1234,50"; null = geen bedrag. */
function normaliseerBedrag(zoek: string): string | null {
  const schoon = zoek.replace(/[€\s]/g, '')
  if (!/^\d[\d.,]*$/.test(schoon)) return null
  // Punt met 1-2 cijfers erachter is een decimaalpunt, anders een duizendtal
  if (/^\d+\.\d{1,2}$/.test(schoon)) return schoon.replace('.', ',')
  return schoon.replace(/\./g, '')
}

/** Zoekt op nummer/omschrijving, klant en bedrag (excl. én incl. BTW). */
export function filterKoppelbaar(items: KoppelbaarItem[], zoek: string): KoppelbaarItem[] {
  const q = zoek.trim().toLowerCase()
  if (!q) return items
  const bedrag = normaliseerBedrag(q)

  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      (item.klantNaam ?? '').toLowerCase().includes(q) ||
      (bedrag !== null &&
        [item.totaalExcl, item.totaalIncl].some((b) =>
          bedragFormatter.format(b).startsWith(bedrag)
        ))
  )
}
