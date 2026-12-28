// src/renderer/src/pages/Projecten/components/ProjectModal.tsx

import { useEffect } from 'react'
import FocusLock from 'react-focus-lock'

import type { Project, ProjectDetail } from '@shared/types'

import { ProjectFormulier } from './ProjectFormulier'

interface Props {
  /** null = nieuw project */
  project: ProjectDetail | null
  onClose: () => void
  onSaved: (project: Project) => void
}

export function ProjectModal({ project, onClose, onSaved }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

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
          aria-labelledby="project-modal-title"
          className="bg-white rounded-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
        >
          <h2 id="project-modal-title" className="text-xl font-bold">
            {project ? 'Project bewerken' : 'Nieuw project'}
          </h2>
          <ProjectFormulier project={project} onCancel={onClose} onSaved={onSaved} />
        </div>
      </FocusLock>
    </div>
  )
}
