// src/renderer/src/components/ProjectSelect.tsx

import type { ComponentProps } from 'react'

import { FormError } from '@renderer/components/FormError'
import { inputClasses } from '@renderer/utils/inputClasses'
import type { Project } from '@shared/types'

interface Props extends ComponentProps<'select'> {
  id: string
  projecten: Project[]
  /** Reeds gekoppeld project: blijft kiesbaar, ook als het is afgerond */
  huidigProjectId?: number | null
  error?: string
  hint?: string
}

export function ProjectSelect({
  id,
  projecten,
  huidigProjectId = null,
  error,
  hint,
  ...selectProps
}: Props) {
  const opties = projecten.filter((p) => p.status === 'actief' || p.id === huidigProjectId)

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-600 mb-1">
        Project
      </label>
      <select id={id} {...selectProps} className={inputClasses(!!error)} aria-invalid={!!error}>
        <option value="">-- Geen project --</option>
        {opties.map((p) => (
          <option key={p.id} value={p.id}>
            {p.naam}
            {p.klantNaam ? ` (${p.klantNaam})` : ''}
            {p.status === 'afgerond' ? ' – afgerond' : ''}
          </option>
        ))}
      </select>
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
      <FormError message={error} />
    </div>
  )
}
