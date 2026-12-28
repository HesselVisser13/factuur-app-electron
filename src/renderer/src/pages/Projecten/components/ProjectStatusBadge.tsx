// src/renderer/src/pages/Projecten/components/ProjectStatusBadge.tsx

import type { ProjectStatus } from '@shared/schemas'

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const isActief = status === 'actief'
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
        isActief ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
      }`}
    >
      {isActief ? 'Actief' : 'Afgerond'}
    </span>
  )
}
