// src/renderer/src/pages/Projecten/Projecten.tsx

import { FolderKanban, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { projectenApi } from '@renderer/api'
import { BtwToggle } from '@renderer/components/BtwToggle'
import { EmptyState } from '@renderer/components/EmptyState'
import { ErrorMessage } from '@renderer/components/ErrorMessage'
import { useToast } from '@renderer/components/Toast'
import { useApi } from '@renderer/hooks/useApi'
import { useLocalStorage } from '@renderer/hooks/useLocalStorage'
import type { ProjectDetail, ProjectOverzicht } from '@shared/types'

import { ProjectenTabel } from './components/ProjectenTabel'
import { ProjectModal } from './components/ProjectModal'

export function Projecten() {
  const navigate = useNavigate()
  const toast = useToast()
  const [toonExcl, setToonExcl] = useLocalStorage<boolean>('projecten_toon_excl', true)
  const [modalOpen, setModalOpen] = useState(false)
  const [bewerkProject, setBewerkProject] = useState<ProjectDetail | null>(null)

  const {
    data: projecten,
    loading,
    error,
    refetch
  } = useApi<ProjectOverzicht[]>(() => projectenApi.getOverzicht(), [])

  /** Haalt eerst de details op: het formulier heeft de huidige koppelingen nodig. */
  const handleEdit = async (id: number): Promise<void> => {
    try {
      setBewerkProject(await projectenApi.getById(id))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Fout bij laden')
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FolderKanban className="w-7 h-7 text-blue-600" aria-hidden="true" />
          Projecten
        </h1>
        <div className="flex items-center gap-3">
          <BtwToggle toonExcl={toonExcl} onChange={setToonExcl} />
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg text-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nieuw project
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={refetch} />}
      {loading && !projecten && <div className="text-center py-12 text-gray-500">Laden...</div>}

      {!error && projecten?.length === 0 && (
        <EmptyState
          icon={FolderKanban}
          title="Nog geen projecten"
          description="Maak een project aan en koppel er facturen en uitgaven aan. Je ziet dan per project je omzet, uitgaven en winst."
          action={{ label: 'Eerste project maken', onClick: () => setModalOpen(true), icon: Plus }}
        />
      )}

      {!error && projecten && projecten.length > 0 && (
        <>
          <ProjectenTabel projecten={projecten} toonExcl={toonExcl} onEdit={handleEdit} />
          <p className="text-xs text-gray-500">
            Omzet telt verstuurde en betaalde facturen. Openstaand is het deel daarvan dat nog niet
            betaald is.
          </p>
        </>
      )}

      {modalOpen && (
        <ProjectModal
          project={null}
          onClose={() => setModalOpen(false)}
          onSaved={(project) => navigate(`/projecten/${project.id}`)}
        />
      )}

      {bewerkProject && (
        <ProjectModal
          project={bewerkProject}
          onClose={() => setBewerkProject(null)}
          onSaved={() => {
            setBewerkProject(null)
            refetch()
          }}
        />
      )}
    </div>
  )
}
