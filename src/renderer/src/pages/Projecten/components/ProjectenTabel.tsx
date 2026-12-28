// src/renderer/src/pages/Projecten/components/ProjectenTabel.tsx

import { Pencil } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { formatCents, type Cents } from '@renderer/utils/money'
import type { ProjectBedrag, ProjectOverzicht } from '@shared/types'

import { ProjectStatusBadge } from './ProjectStatusBadge'

interface Props {
  projecten: ProjectOverzicht[]
  toonExcl: boolean
  onEdit: (id: number) => void
}

export function ProjectenTabel({ projecten, toonExcl, onEdit }: Props) {
  const navigate = useNavigate()
  const cents = (b: ProjectBedrag): number => (toonExcl ? b.excl : b.incl)
  const bedrag = (b: ProjectBedrag): string => formatCents(cents(b) as Cents)

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
          <tr>
            {['Project', 'Status'].map((kop) => (
              <th key={kop} scope="col" className="text-left px-4 py-3">
                {kop}
              </th>
            ))}
            {['Omzet', 'Openstaand', 'Uitgaven', 'Winst'].map((kop) => (
              <th key={kop} scope="col" className="text-right px-4 py-3">
                {kop}
              </th>
            ))}
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Acties</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {projecten.map((p) => (
            <tr
              key={p.id}
              onClick={(e) => {
                // Links en knoppen in de rij regelen hun eigen klik
                if ((e.target as HTMLElement).closest('a, button')) return
                navigate(`/projecten/${p.id}`)
              }}
              className="border-t border-gray-100 hover:bg-gray-50 cursor-pointer"
            >
              <td className="px-4 py-3 font-medium">
                <Link to={`/projecten/${p.id}`} className="text-blue-600 hover:underline">
                  {p.naam}
                </Link>
              </td>
              <td className="px-4 py-3">
                <ProjectStatusBadge status={p.status} />
              </td>
              <td className="px-4 py-3 text-right">{bedrag(p.resultaat.omzet)}</td>
              <td className="px-4 py-3 text-right text-gray-600">
                {bedrag(p.resultaat.openstaand)}
              </td>
              <td className="px-4 py-3 text-right">{bedrag(p.resultaat.uitgaven)}</td>
              <td
                className={`px-4 py-3 text-right font-medium ${
                  cents(p.resultaat.winst) < 0 ? 'text-red-700' : 'text-gray-900'
                }`}
              >
                {bedrag(p.resultaat.winst)}
              </td>
              <td className="px-4 py-2 text-right">
                <button
                  type="button"
                  onClick={() => onEdit(p.id)}
                  aria-label={`Bewerk ${p.naam}`}
                  className="px-3 py-1.5 rounded-lg text-sm font-medium text-blue-600 hover:bg-blue-50 inline-flex items-center gap-2"
                >
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                  Bewerken
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
