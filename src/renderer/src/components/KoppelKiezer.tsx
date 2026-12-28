// src/renderer/src/components/KoppelKiezer.tsx

import { useState } from 'react'

import { STATUS_CONFIG } from '@renderer/pages/Facturen/statusConfig'
import { OFFERTE_STATUS_CONFIG } from '@renderer/pages/Offertes/offerteStatusConfig'
import { formatCurrency, formatDate } from '@renderer/utils/formatters'
import { inputClasses } from '@renderer/utils/inputClasses'
import { filterKoppelbaar } from '@renderer/utils/koppel-filter'
import type { FactuurStatus, KoppelSoort, OfferteStatus } from '@shared/schemas'
import type { KoppelbaarItem } from '@shared/types'

interface Props {
  soort: KoppelSoort
  items: KoppelbaarItem[]
  geselecteerd: number[]
  onChange: (ids: number[]) => void
  toonExcl: boolean
  /** Items van dit project gelden als vrij en staan bovenaan */
  huidigProjectId?: number
}

const PLACEHOLDERS: Record<KoppelSoort, string> = {
  factuur: 'Zoek op nummer, klant of bedrag...',
  offerte: 'Zoek op nummer, klant of bedrag...',
  uitgave: 'Zoek op omschrijving of bedrag...'
}

function statusLabel(soort: KoppelSoort, status: string | null): string | null {
  if (status === null) return null
  return soort === 'offerte'
    ? OFFERTE_STATUS_CONFIG[status as OfferteStatus].label
    : STATUS_CONFIG[status as FactuurStatus].label
}

/** Doorzoekbare lijst met vinkjes om facturen, offertes of uitgaven te kiezen. */
export function KoppelKiezer({
  soort,
  items,
  geselecteerd,
  onChange,
  toonExcl,
  huidigProjectId
}: Props) {
  const [zoek, setZoek] = useState('')
  const [toonAndere, setToonAndere] = useState(false)

  const isHuidig = (i: KoppelbaarItem): boolean =>
    huidigProjectId !== undefined && i.projectId === huidigProjectId
  const isVrij = (i: KoppelbaarItem): boolean => i.projectId === null || isHuidig(i)

  const gesorteerd = [...items.filter(isHuidig), ...items.filter((i) => !isHuidig(i))]
  const beschikbaar = toonAndere ? gesorteerd : gesorteerd.filter(isVrij)
  const aantalAndere = items.filter((i) => !isVrij(i)).length
  const zichtbaar = filterKoppelbaar(beschikbaar, zoek)

  const toggle = (id: number): void =>
    onChange(
      geselecteerd.includes(id) ? geselecteerd.filter((g) => g !== id) : [...geselecteerd, id]
    )

  /** Bij verbergen ook de selectie opschonen, zodat niets ongezien verhuist. */
  const toggleAndere = (tonen: boolean): void => {
    setToonAndere(tonen)
    if (!tonen) {
      const vrij = new Set(items.filter(isVrij).map((i) => i.id))
      onChange(geselecteerd.filter((id) => vrij.has(id)))
    }
  }

  return (
    <div className="space-y-3">
      <input
        type="search"
        value={zoek}
        onChange={(e) => setZoek(e.target.value)}
        onKeyDown={(e) => {
          // Niet het omliggende formulier versturen
          if (e.key === 'Enter') e.preventDefault()
        }}
        placeholder={PLACEHOLDERS[soort]}
        aria-label={PLACEHOLDERS[soort]}
        className={inputClasses(false)}
      />

      {aantalAndere > 0 && (
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input
            type="checkbox"
            checked={toonAndere}
            onChange={(e) => toggleAndere(e.target.checked)}
            className="rounded"
          />
          Toon ook items van andere projecten ({aantalAndere}); kiezen verplaatst ze
        </label>
      )}

      <div className="border border-gray-200 rounded-lg max-h-64 overflow-y-auto divide-y divide-gray-100">
        {zichtbaar.length === 0 && (
          <p className="p-4 text-sm text-gray-500 text-center">
            {zoek.trim()
              ? 'Niets gevonden met deze zoekterm.'
              : 'Niets beschikbaar om te koppelen.'}
          </p>
        )}
        {zichtbaar.map((item) => {
          const details = [
            formatDate(item.datum),
            item.klantNaam,
            statusLabel(soort, item.status),
            !isVrij(item) && `nu bij: ${item.projectNaam}`
          ].filter(Boolean)
          return (
            <label
              key={item.id}
              className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={geselecteerd.includes(item.id)}
                onChange={() => toggle(item.id)}
                className="rounded shrink-0"
              />
              <span className="flex-1 min-w-0">
                <span className="block font-medium truncate">{item.label}</span>
                <span className="block text-xs text-gray-500 truncate">{details.join(' · ')}</span>
              </span>
              <span className="shrink-0">
                {formatCurrency(toonExcl ? item.totaalExcl : item.totaalIncl)}
              </span>
            </label>
          )
        })}
      </div>

      <p className="text-xs text-gray-500" aria-live="polite">
        {geselecteerd.length} geselecteerd · bedragen {toonExcl ? 'excl.' : 'incl.'} BTW
      </p>
    </div>
  )
}
