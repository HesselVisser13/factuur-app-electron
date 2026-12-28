// src/renderer/src/pages/Projecten/components/ProjectModal.tsx

import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import FocusLock from 'react-focus-lock'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { klantenApi, projectenApi } from '@renderer/api'
import { FormError } from '@renderer/components/FormError'
import { useToast } from '@renderer/components/Toast'
import { useApi } from '@renderer/hooks/useApi'
import { useLocalStorage } from '@renderer/hooks/useLocalStorage'
import { inputClasses } from '@renderer/utils/inputClasses'
import { klantDisplayNaam } from '@shared/klant-utils'
import { ProjectStatusSchema, type Koppelingen, type ProjectInput } from '@shared/schemas'
import type { Klant, Project } from '@shared/types'

import { KoppelSectie } from './KoppelSectie'

const ProjectFormSchema = z.object({
  naam: z.string().trim().min(1, 'Naam is verplicht').max(100, 'Max 100 tekens'),
  omschrijving: z.string().trim().max(1000, 'Max 1000 tekens'),
  status: ProjectStatusSchema,
  klantId: z.string()
})

type ProjectFormValues = z.infer<typeof ProjectFormSchema>

interface Props {
  project: Project | null
  onClose: () => void
  onSaved: (project: Project) => void
}

export function ProjectModal({ project, onClose, onSaved }: Props) {
  const toast = useToast()
  const [toonExcl] = useLocalStorage<boolean>('projecten_toon_excl', true)
  const [koppelingen, setKoppelingen] = useState<Koppelingen>({
    factuur: [],
    offerte: [],
    uitgave: []
  })
  const { data: klanten, error: klantenError } = useApi<Klant[]>(() => klantenApi.getAll(), [])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(ProjectFormSchema),
    defaultValues: {
      naam: project?.naam ?? '',
      omschrijving: project?.omschrijving ?? '',
      status: project?.status ?? 'actief',
      klantId: project?.klantId ? String(project.klantId) : ''
    },
    mode: 'onBlur'
  })

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const onSubmit = async (values: ProjectFormValues): Promise<void> => {
    const input: ProjectInput = {
      naam: values.naam,
      omschrijving: values.omschrijving || undefined,
      status: values.status,
      klantId: values.klantId ? parseInt(values.klantId, 10) : null
    }
    try {
      let opgeslagen: Project
      if (project) {
        opgeslagen = await projectenApi.update({ ...input, id: project.id })
        toast.success('Project bijgewerkt')
      } else {
        opgeslagen = await projectenApi.create({ ...input, koppelingen })
        toast.success('Project aangemaakt')
      }
      onSaved(opgeslagen)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Onbekende fout')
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
          aria-labelledby="project-modal-title"
          className="bg-white rounded-xl w-full max-h-[90vh] overflow-y-auto"
        >
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="p-6 space-y-4">
            <h2 id="project-modal-title" className="text-xl font-bold">
              {project ? 'Project bewerken' : 'Nieuw project'}
            </h2>

            <div>
              <label htmlFor="p-naam" className="block text-sm font-medium text-gray-600 mb-1">
                Naam *
              </label>
              <input
                id="p-naam"
                type="text"
                placeholder="Bijv. Verbouwing badkamer"
                {...register('naam')}
                className={inputClasses(!!errors.naam)}
                aria-invalid={!!errors.naam}
              />
              <FormError message={errors.naam?.message} />
            </div>

            {/* Pas tonen als de klanten geladen zijn, anders verliest de select zijn waarde */}
            {klanten && (
              <div>
                <label htmlFor="p-klant" className="block text-sm font-medium text-gray-600 mb-1">
                  Klant (optioneel)
                </label>
                <select id="p-klant" {...register('klantId')} className={inputClasses(false)}>
                  <option value="">-- Geen klant --</option>
                  {klanten.map((k) => (
                    <option key={k.id} value={k.id}>
                      {klantDisplayNaam(k)}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <FormError message={klantenError ?? undefined} />

            <div>
              <label htmlFor="p-status" className="block text-sm font-medium text-gray-600 mb-1">
                Status
              </label>
              <select id="p-status" {...register('status')} className={inputClasses(false)}>
                <option value="actief">Actief</option>
                <option value="afgerond">Afgerond</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="p-omschrijving"
                className="block text-sm font-medium text-gray-600 mb-1"
              >
                Omschrijving
              </label>
              <textarea
                id="p-omschrijving"
                rows={3}
                {...register('omschrijving')}
                className={inputClasses(!!errors.omschrijving)}
                aria-invalid={!!errors.omschrijving}
              />
              <FormError message={errors.omschrijving?.message} />
            </div>

            {/* Bestaand project: koppelen gaat via de secties op de projectpagina */}
            {!project && (
              <KoppelSectie value={koppelingen} onChange={setKoppelingen} toonExcl={toonExcl} />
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
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg text-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Opslaan...' : project ? 'Bijwerken' : 'Aanmaken'}
              </button>
            </div>
          </form>
        </div>
      </FocusLock>
    </div>
  )
}
