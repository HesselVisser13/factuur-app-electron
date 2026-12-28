// src/renderer/src/pages/Facturen/components/ProjectKoppelModal.tsx

import { useEffect, useState } from 'react'
import FocusLock from 'react-focus-lock'

import { projectenApi } from '@renderer/api'
import { ErrorMessage } from '@renderer/components/ErrorMessage'
import { ProjectSelect } from '@renderer/components/ProjectSelect'
import { useToast } from '@renderer/components/Toast'
import { useApi } from '@renderer/hooks/useApi'
import type { Factuur, ProjectOverzicht } from '@shared/types'

interface Props {
  factuur: Factuur
  onClose: () => void
  onSaved: () => void
}

/** Koppelt ook verstuurde en betaalde facturen, die verder niet bewerkbaar zijn. */
export function ProjectKoppelModal({ factuur, onClose, onSaved }: Props) {
  const toast = useToast()
  const [projectId, setProjectId] = useState<number | null>(factuur.projectId)
  const [saving, setSaving] = useState(false)
  const {
    data: projecten,
    error,
    refetch
  } = useApi<ProjectOverzicht[]>(() => projectenApi.getOverzicht(), [])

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
      await projectenApi.koppel({ soort: 'factuur', ids: [factuur.id], projectId })
      toast.success(projectId === null ? 'Koppeling verwijderd' : 'Factuur gekoppeld aan project')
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
      <FocusLock returnFocus className="w-full max-w-md">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="koppel-modal-title"
          className="bg-white rounded-xl w-full p-6 space-y-4"
        >
          <h2 id="koppel-modal-title" className="text-xl font-bold">
            Factuur {factuur.factuurNummer} koppelen
          </h2>

          {error && <ErrorMessage message={error} onRetry={refetch} />}
          {projecten && (
            <ProjectSelect
              id="koppel-project"
              projecten={projecten}
              huidigProjectId={factuur.projectId}
              value={projectId ?? ''}
              onChange={(e) => setProjectId(e.target.value ? parseInt(e.target.value, 10) : null)}
              hint={
                projecten.length === 0 ? 'Maak eerst een project aan onder Projecten.' : undefined
              }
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
              disabled={saving || !projecten || projectId === factuur.projectId}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg text-sm disabled:opacity-50"
            >
              {saving ? 'Opslaan...' : 'Opslaan'}
            </button>
          </div>
        </div>
      </FocusLock>
    </div>
  )
}
