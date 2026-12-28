// src/renderer/src/pages/ProjectDetail/KoppelModal.tsx

import { useEffect, useState } from 'react'
import FocusLock from 'react-focus-lock'

import { projectenApi } from '@renderer/api'
import { ErrorMessage } from '@renderer/components/ErrorMessage'
import { KoppelKiezer } from '@renderer/components/KoppelKiezer'
import { useToast } from '@renderer/components/Toast'
import { useApi } from '@renderer/hooks/useApi'
import type { KoppelSoort } from '@shared/schemas'
import type { Koppelbaar, Project } from '@shared/types'

interface Props {
  project: Project
  soort: KoppelSoort
  toonExcl: boolean
  onClose: () => void
  onSaved: () => void
}

const TITELS: Record<KoppelSoort, string> = {
  factuur: 'Facturen koppelen',
  offerte: 'Offertes koppelen',
  uitgave: 'Uitgaven koppelen'
}

export function KoppelModal({ project, soort, toonExcl, onClose, onSaved }: Props) {
  const toast = useToast()
  const [ids, setIds] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const {
    data: koppelbaar,
    loading,
    error,
    refetch
  } = useApi<Koppelbaar>(() => projectenApi.getKoppelbaar(), [])

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const handleSave = async (): Promise<void> => {
    setSaving(true)
    try {
      await projectenApi.koppel({ soort, ids, projectId: project.id })
      toast.success(`${ids.length} gekoppeld aan ${project.naam}`)
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Koppelen mislukt')
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <FocusLock returnFocus className="w-full max-w-2xl">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="koppel-titel"
          className="bg-white rounded-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
        >
          <h2 id="koppel-titel" className="text-xl font-bold">
            {TITELS[soort]}
          </h2>

          {error && <ErrorMessage message={error} onRetry={refetch} />}
          {loading && <p className="text-sm text-gray-500">Laden...</p>}
          {koppelbaar && (
            <KoppelKiezer
              soort={soort}
              items={koppelbaar[soort].filter((i) => i.projectId !== project.id)}
              geselecteerd={ids}
              onChange={setIds}
              toonExcl={toonExcl}
            />
          )}

          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium"
            >
              Annuleren
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || ids.length === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg text-sm disabled:opacity-50"
            >
              {saving ? 'Koppelen...' : 'Koppelen'}
            </button>
          </div>
        </div>
      </FocusLock>
    </div>
  )
}
