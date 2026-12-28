// src/renderer/src/pages/Projecten/components/KoppelSectie.tsx

import { ChevronDown, ChevronRight } from 'lucide-react'
import { useState } from 'react'

import { projectenApi } from '@renderer/api'
import { ErrorMessage } from '@renderer/components/ErrorMessage'
import { KoppelKiezer } from '@renderer/components/KoppelKiezer'
import { useApi } from '@renderer/hooks/useApi'
import type { Koppelingen, KoppelSoort } from '@shared/schemas'
import type { Koppelbaar } from '@shared/types'

interface Props {
  value: Koppelingen
  onChange: (value: Koppelingen) => void
  toonExcl: boolean
  /** Bij bewerken: items van dit project staan bovenaan en zijn uit te vinken */
  huidigProjectId?: number
}

const TABS: { soort: KoppelSoort; label: string }[] = [
  { soort: 'factuur', label: 'Facturen' },
  { soort: 'uitgave', label: 'Uitgaven' },
  { soort: 'offerte', label: 'Offertes' }
]

/** Inklapbaar onderdeel van het projectformulier om items te koppelen. */
export function KoppelSectie({ value, onChange, toonExcl, huidigProjectId }: Props) {
  const [open, setOpen] = useState(huidigProjectId !== undefined)
  const [soort, setSoort] = useState<KoppelSoort>('factuur')
  const {
    data: koppelbaar,
    error,
    refetch
  } = useApi<Koppelbaar>(() => projectenApi.getKoppelbaar(), [])

  const totaal = TABS.reduce((som, t) => som + value[t.soort].length, 0)
  const Chevron = open ? ChevronDown : ChevronRight

  return (
    <div className="border border-gray-200 rounded-lg">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center gap-2 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg"
      >
        <Chevron className="w-4 h-4 shrink-0" aria-hidden="true" />
        Facturen, uitgaven en offertes koppelen
        <span className="text-gray-500 font-normal">
          {totaal > 0 ? `(${totaal} gekozen)` : '(optioneel)'}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3">
          <div role="group" aria-label="Soort" className="flex gap-2">
            {TABS.map((t) => (
              <button
                key={t.soort}
                type="button"
                aria-pressed={soort === t.soort}
                onClick={() => setSoort(t.soort)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                  soort === t.soort
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {t.label}
                {value[t.soort].length > 0 && ` (${value[t.soort].length})`}
              </button>
            ))}
          </div>

          {error && <ErrorMessage message={error} onRetry={refetch} />}
          {koppelbaar && (
            <KoppelKiezer
              key={soort}
              soort={soort}
              items={koppelbaar[soort]}
              huidigProjectId={huidigProjectId}
              geselecteerd={value[soort]}
              onChange={(ids) => onChange({ ...value, [soort]: ids })}
              toonExcl={toonExcl}
            />
          )}
        </div>
      )}
    </div>
  )
}
