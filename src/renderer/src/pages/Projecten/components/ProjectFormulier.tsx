// src/renderer/src/pages/Projecten/components/ProjectFormulier.tsx

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { projectenApi } from '@renderer/api'
import { FormError } from '@renderer/components/FormError'
import { useToast } from '@renderer/components/Toast'
import { useLocalStorage } from '@renderer/hooks/useLocalStorage'
import { inputClasses } from '@renderer/utils/inputClasses'
import { ProjectStatusSchema, type Koppelingen, type ProjectCreate } from '@shared/schemas'
import type { Project, ProjectDetail } from '@shared/types'

import { KoppelSectie } from './KoppelSectie'

const ProjectFormSchema = z.object({
  naam: z.string().trim().min(1, 'Naam is verplicht').max(100, 'Max 100 tekens'),
  omschrijving: z.string().trim().max(1000, 'Max 1000 tekens'),
  status: ProjectStatusSchema
})

type ProjectFormValues = z.infer<typeof ProjectFormSchema>

interface Props {
  /** null = nieuw project */
  project: ProjectDetail | null
  onCancel: () => void
  onSaved: (project: Project) => void
}

/** Eén formulier voor aanmaken (in de modal) en bewerken (op de projectpagina). */
export function ProjectFormulier({ project, onCancel, onSaved }: Props) {
  const toast = useToast()
  const [toonExcl] = useLocalStorage<boolean>('projecten_toon_excl', true)
  const [beginKoppelingen] = useState<Koppelingen>(() => ({
    factuur: project?.facturen.map((f) => f.id) ?? [],
    offerte: project?.offertes.map((o) => o.id) ?? [],
    uitgave: project?.uitgaven.map((u) => u.id) ?? []
  }))
  const [koppelingen, setKoppelingen] = useState(beginKoppelingen)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(ProjectFormSchema),
    defaultValues: {
      naam: project?.naam ?? '',
      omschrijving: project?.omschrijving ?? '',
      status: project?.status ?? 'actief'
    },
    mode: 'onBlur'
  })

  const onSubmit = async (values: ProjectFormValues): Promise<void> => {
    const input: ProjectCreate = {
      naam: values.naam,
      omschrijving: values.omschrijving || undefined,
      status: values.status,
      // Niet aangeraakt = niet meesturen, dan blijven koppelingen ongemoeid
      koppelingen: koppelingen === beginKoppelingen ? undefined : koppelingen
    }
    try {
      const opgeslagen = project
        ? await projectenApi.update({ ...input, id: project.id })
        : await projectenApi.create(input)
      toast.success(project ? 'Project bijgewerkt' : 'Project aangemaakt')
      onSaved(opgeslagen)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Onbekende fout')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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

      <KoppelSectie
        value={koppelingen}
        onChange={setKoppelingen}
        toonExcl={toonExcl}
        huidigProjectId={project?.id}
      />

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
        <label htmlFor="p-omschrijving" className="block text-sm font-medium text-gray-600 mb-1">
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

      <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium"
        >
          Annuleren
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg text-sm disabled:opacity-50"
        >
          {isSubmitting ? 'Opslaan...' : project ? 'Opslaan' : 'Aanmaken'}
        </button>
      </div>
    </form>
  )
}
