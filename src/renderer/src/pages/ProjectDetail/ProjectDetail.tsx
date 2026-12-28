// src/renderer/src/pages/ProjectDetail/ProjectDetail.tsx

import { ArrowLeft, Link2, Pencil, Trash2, Unlink } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { projectenApi } from '@renderer/api'
import { BtwToggle } from '@renderer/components/BtwToggle'
import { Card } from '@renderer/components/Card'
import { useConfirm } from '@renderer/components/ConfirmDialog'
import { ErrorMessage } from '@renderer/components/ErrorMessage'
import { SectionHeader } from '@renderer/components/SectionHeader'
import { useToast } from '@renderer/components/Toast'
import { useApi } from '@renderer/hooks/useApi'
import { useLocalStorage } from '@renderer/hooks/useLocalStorage'
import { STATUS_CONFIG } from '@renderer/pages/Facturen/statusConfig'
import { OFFERTE_STATUS_CONFIG } from '@renderer/pages/Offertes/offerteStatusConfig'
import { ProjectFormulier } from '@renderer/pages/Projecten/components/ProjectFormulier'
import { ProjectStatusBadge } from '@renderer/pages/Projecten/components/ProjectStatusBadge'
import { formatCurrency, formatDate } from '@renderer/utils/formatters'
import { formatCents, type Cents } from '@renderer/utils/money'
import { CATEGORIEEN } from '@shared/constants'
import type { KoppelSoort } from '@shared/schemas'
import type {
  ProjectBedrag,
  ProjectDetail as ProjectDetailData,
  ProjectDocument
} from '@shared/types'

import { KoppelModal } from './KoppelModal'

export function ProjectDetail() {
  const id = parseInt(useParams<{ id: string }>().id ?? '', 10)
  const [searchParams, setSearchParams] = useSearchParams()
  const bewerken = searchParams.has('bewerken')
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()

  const [toonExcl, setToonExcl] = useLocalStorage<boolean>('projecten_toon_excl', true)
  const [koppelSoort, setKoppelSoort] = useState<KoppelSoort | null>(null)
  const [ontkoppelen, setOntkoppelen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const {
    data: project,
    error,
    refetch
  } = useApi<ProjectDetailData>(() => projectenApi.getById(id), [id])

  if (error) {
    return (
      <div className="max-w-6xl mx-auto">
        <ErrorMessage message={error} onRetry={refetch} />
      </div>
    )
  }
  if (!project) {
    return <div className="text-center py-12 text-gray-500">Laden...</div>
  }

  if (bewerken) {
    const sluiten = (): void => setSearchParams({}, { replace: true })
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Project bewerken</h1>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <ProjectFormulier
            key={project.id}
            project={project}
            onCancel={sluiten}
            onSaved={() => {
              refetch()
              sluiten()
            }}
          />
        </div>
      </div>
    )
  }

  const handleDelete = async (): Promise<void> => {
    const ok = await confirm({
      title: 'Project verwijderen',
      message: `Weet je zeker dat je "${project.naam}" wilt verwijderen?`,
      variant: 'danger',
      confirmText: 'Verwijderen'
    })
    if (!ok) return

    setDeleting(true)
    try {
      await projectenApi.delete(project.id)
      toast.success('Project verwijderd')
      navigate('/projecten')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verwijderen mislukt')
      setDeleting(false)
    }
  }

  const handleOntkoppel = async (soort: KoppelSoort, itemId: number): Promise<void> => {
    if (ontkoppelen) return
    setOntkoppelen(true)
    try {
      await projectenApi.koppel({ soort, ids: [itemId], projectId: null })
      toast.success('Koppeling verwijderd')
      refetch()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ontkoppelen mislukt')
    } finally {
      setOntkoppelen(false)
    }
  }

  const { omzet, openstaand, uitgaven, winst } = project.resultaat
  const cents = (b: ProjectBedrag): number => (toonExcl ? b.excl : b.incl)
  const totaal = (b: ProjectBedrag): string => formatCents(cents(b) as Cents)
  const documentBedrag = (d: ProjectDocument<string>): string =>
    formatCurrency(toonExcl ? d.totaalExcl : d.totaalIncl)

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link
        to="/projecten"
        className="text-sm text-gray-600 hover:text-gray-900 inline-flex items-center gap-1"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Alle projecten
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            {project.naam}
            <ProjectStatusBadge status={project.status} />
          </h1>
          {project.omschrijving && (
            <p className="text-sm text-gray-600 mt-2 whitespace-pre-line">{project.omschrijving}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <BtwToggle toonExcl={toonExcl} onChange={setToonExcl} />
          <button
            type="button"
            onClick={() => setSearchParams({ bewerken: '1' }, { replace: true })}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg text-sm flex items-center gap-2"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
            Bewerken
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            aria-label="Project verwijderen"
            title="Verwijderen"
            className="p-2 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card label="Omzet" value={totaal(omzet)} sub="Verstuurd en betaald" />
        <Card label="Openstaand" value={totaal(openstaand)} sub="Onderdeel van de omzet" />
        <Card label="Uitgaven" value={totaal(uitgaven)} />
        <Card
          label={cents(winst) < 0 ? 'Verlies' : 'Winst'}
          value={totaal(winst)}
          sub="Omzet − uitgaven"
          tone={cents(winst) < 0 ? 'danger' : 'success'}
        />
      </div>

      <Lijst
        onKoppel={() => setKoppelSoort('factuur')}
        onOntkoppel={(itemId) => handleOntkoppel('factuur', itemId)}
        bezig={ontkoppelen}
        titel="Facturen"
        leeg="Nog geen facturen gekoppeld."
        koppen={['Nummer', 'Datum', 'Klant', 'Status', 'Bedrag']}
        rijen={project.facturen.map((f) => ({
          id: f.id,
          naam: f.nummer,
          cellen: [
            <DocumentLink key="nr" to={`/facturen/${f.id}`} nummer={f.nummer} />,
            formatDate(f.datum),
            f.klantNaam,
            <StatusLabel key="st" {...STATUS_CONFIG[f.status]} />,
            documentBedrag(f)
          ]
        }))}
      />

      <Lijst
        onKoppel={() => setKoppelSoort('uitgave')}
        onOntkoppel={(itemId) => handleOntkoppel('uitgave', itemId)}
        bezig={ontkoppelen}
        titel="Uitgaven"
        leeg="Nog geen uitgaven gekoppeld."
        koppen={['Omschrijving', 'Datum', 'Categorie', 'Bedrag']}
        rijen={project.uitgaven.map((u) => ({
          id: u.id,
          naam: u.omschrijving,
          cellen: [
            u.omschrijving,
            formatDate(u.datum),
            CATEGORIEEN.find((c) => c.value === u.categorie)?.label ?? u.categorie ?? '-',
            formatCurrency(toonExcl ? u.bedragExcl : u.bedragIncl)
          ]
        }))}
      />

      <Lijst
        onKoppel={() => setKoppelSoort('offerte')}
        onOntkoppel={(itemId) => handleOntkoppel('offerte', itemId)}
        bezig={ontkoppelen}
        titel="Offertes (tellen niet mee als omzet)"
        leeg="Nog geen offertes gekoppeld."
        koppen={['Nummer', 'Datum', 'Klant', 'Status', 'Bedrag']}
        rijen={project.offertes.map((o) => ({
          id: o.id,
          naam: o.nummer,
          cellen: [
            <DocumentLink key="nr" to={`/offertes/${o.id}`} nummer={o.nummer} />,
            formatDate(o.datum),
            o.klantNaam,
            <StatusLabel key="st" {...OFFERTE_STATUS_CONFIG[o.status]} />,
            documentBedrag(o)
          ]
        }))}
      />

      {koppelSoort && (
        <KoppelModal
          project={project}
          soort={koppelSoort}
          toonExcl={toonExcl}
          onClose={() => setKoppelSoort(null)}
          onSaved={() => {
            setKoppelSoort(null)
            refetch()
          }}
        />
      )}
    </div>
  )
}

function DocumentLink({ to, nummer }: { to: string; nummer: string }) {
  return (
    <Link to={to} className="font-mono text-blue-600 hover:underline">
      {nummer}
    </Link>
  )
}

function StatusLabel({ label, classes }: { label: string; classes: string }) {
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${classes}`}>{label}</span>
}

interface LijstProps {
  titel: string
  leeg: string
  /** De laatste kolom is het bedrag en wordt rechts uitgelijnd */
  koppen: string[]
  rijen: { id: number; naam: string; cellen: ReactNode[] }[]
  bezig: boolean
  onKoppel: () => void
  onOntkoppel: (id: number) => void
}

function Lijst({ titel, leeg, koppen, rijen, bezig, onKoppel, onOntkoppel }: LijstProps) {
  const uitlijning = (i: number): string => (i === koppen.length - 1 ? 'text-right' : 'text-left')

  return (
    <section>
      <SectionHeader
        title={titel}
        action={
          <button
            type="button"
            onClick={onKoppel}
            className="text-sm font-medium text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg inline-flex items-center gap-2"
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
            Koppelen
          </button>
        }
      />
      {rijen.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-center text-gray-500 text-sm">
          {leeg}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                {koppen.map((kop, i) => (
                  <th key={kop} scope="col" className={`px-4 py-3 ${uitlijning(i)}`}>
                    {kop}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 w-12">
                  <span className="sr-only">Acties</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rijen.map((rij) => (
                <tr key={rij.id} className="border-t border-gray-100">
                  {rij.cellen.map((cel, i) => (
                    <td key={koppen[i]} className={`px-4 py-3 ${uitlijning(i)}`}>
                      {cel}
                    </td>
                  ))}
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onOntkoppel(rij.id)}
                      disabled={bezig}
                      aria-label={`Ontkoppel ${rij.naam}`}
                      title="Ontkoppelen"
                      className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-red-600 disabled:opacity-50"
                    >
                      <Unlink className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
