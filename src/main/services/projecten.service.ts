// src/main/services/projecten.service.ts

import type { Prisma, Project as ProjectRow } from '../../generated/prisma/client'
import { klantDisplayNaam } from '../../shared/klant-utils'
import {
  KoppelSoortSchema,
  type FactuurStatus,
  type Koppelingen,
  type KoppelProject,
  type OfferteStatus,
  type ProjectCreate,
  type ProjectInput,
  type ProjectUpdate
} from '../../shared/schemas'
import type { Koppelbaar, Project, ProjectDetail, ProjectOverzicht } from '../../shared/types'
import { getDatabase } from '../db/client'
import { log } from '../logger'

import { berekenProjectResultaat } from './project-resultaat'

function serializeProject(p: ProjectRow): Project {
  return {
    id: p.id,
    naam: p.naam,
    omschrijving: p.omschrijving,
    status: p.status as Project['status'],
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString()
  }
}

function toData(input: ProjectInput) {
  return {
    naam: input.naam,
    omschrijving: input.omschrijving || null,
    status: input.status
  }
}

/**
 * Koppelen mag bij elke status: het project is interne administratie en
 * verandert niets aan de inhoud van een al verstuurde factuur of offerte.
 */
async function koppelItems(
  tx: Prisma.TransactionClient,
  { soort, ids, projectId }: KoppelProject
): Promise<void> {
  const uniek = [...new Set(ids)]
  const data = { projectId }
  const where = { id: { in: uniek } }

  const { count } =
    soort === 'factuur'
      ? await tx.factuur.updateMany({ where, data })
      : soort === 'offerte'
        ? await tx.offerte.updateMany({ where, data })
        : await tx.transactie.updateMany({ where: { ...where, type: 'uitgave' }, data })

  // Gooien draait de hele transactie terug
  if (count !== uniek.length) {
    throw new Error('Een of meer gekozen items bestaan niet meer. Ververs en probeer opnieuw.')
  }
}

async function koppelAlles(
  tx: Prisma.TransactionClient,
  projectId: number,
  koppelingen: Koppelingen
): Promise<void> {
  for (const soort of KoppelSoortSchema.options) {
    const ids = koppelingen[soort]
    if (ids.length > 0) await koppelItems(tx, { soort, ids, projectId })
  }
}

export class ProjectenService {
  /** Alle projecten met resultaat; actieve projecten eerst. */
  async getOverzicht(): Promise<ProjectOverzicht[]> {
    const prisma = getDatabase()
    const rows = await prisma.project.findMany({
      include: {
        facturen: { select: { status: true, totaalExcl: true, totaalIncl: true } },
        transacties: { select: { type: true, bedragExcl: true, bedragIncl: true } }
      },
      orderBy: [{ status: 'asc' }, { naam: 'asc' }]
    })

    return rows.map((p) => ({
      ...serializeProject(p),
      resultaat: berekenProjectResultaat(p.facturen, p.transacties)
    }))
  }

  async getById(id: number): Promise<ProjectDetail> {
    const prisma = getDatabase()
    const p = await prisma.project.findUnique({
      where: { id },
      include: {
        facturen: { include: { klant: true }, orderBy: { datum: 'desc' } },
        offertes: { include: { klant: true }, orderBy: { datum: 'desc' } },
        transacties: { where: { type: 'uitgave' }, orderBy: { datum: 'desc' } }
      }
    })
    if (!p) throw new Error('Project niet gevonden')

    return {
      ...serializeProject(p),
      resultaat: berekenProjectResultaat(p.facturen, p.transacties),
      facturen: p.facturen.map((f) => ({
        id: f.id,
        nummer: f.factuurNummer,
        klantNaam: klantDisplayNaam(f.klant),
        datum: f.datum.toISOString(),
        status: f.status as FactuurStatus,
        totaalExcl: f.totaalExcl,
        totaalIncl: f.totaalIncl
      })),
      offertes: p.offertes.map((o) => ({
        id: o.id,
        nummer: o.offerteNummer,
        klantNaam: klantDisplayNaam(o.klant),
        datum: o.datum.toISOString(),
        status: o.status as OfferteStatus,
        totaalExcl: o.totaalExcl,
        totaalIncl: o.totaalIncl
      })),
      uitgaven: p.transacties.map((t) => ({
        id: t.id,
        omschrijving: t.omschrijving,
        categorie: t.categorie,
        datum: t.datum.toISOString(),
        bedragExcl: t.bedragExcl,
        bedragIncl: t.bedragIncl
      }))
    }
  }

  /** Maakt een project aan en koppelt in één transactie de gekozen items. */
  async create(input: ProjectCreate): Promise<Project> {
    const row = await getDatabase().$transaction(async (tx) => {
      const project = await tx.project.create({ data: toData(input) })
      if (input.koppelingen) await koppelAlles(tx, project.id, input.koppelingen)
      return project
    })
    log.info(`[projecten] Aangemaakt: id ${row.id}`)
    return serializeProject(row)
  }

  /** Werkt een project bij; met koppelingen worden niet-genoemde items ontkoppeld. */
  async update(input: ProjectUpdate): Promise<Project> {
    const { id, koppelingen } = input
    const row = await getDatabase().$transaction(async (tx) => {
      const project = await tx.project.update({ where: { id }, data: toData(input) })
      if (koppelingen) {
        const los = (ids: number[]) => ({
          where: { projectId: id, id: { notIn: ids } },
          data: { projectId: null }
        })
        await tx.factuur.updateMany(los(koppelingen.factuur))
        await tx.offerte.updateMany(los(koppelingen.offerte))
        await tx.transactie.updateMany(los(koppelingen.uitgave))
        await koppelAlles(tx, id, koppelingen)
      }
      return project
    })
    log.info(`[projecten] Bijgewerkt: id ${row.id}`)
    return serializeProject(row)
  }

  async delete(id: number): Promise<void> {
    const prisma = getDatabase()
    const { _count } = await prisma.project.findUniqueOrThrow({
      where: { id },
      select: { _count: { select: { facturen: true, offertes: true, transacties: true } } }
    })

    if (_count.facturen + _count.offertes + _count.transacties > 0) {
      throw new Error(
        'Aan dit project zijn nog facturen, offertes of uitgaven gekoppeld. ' +
          'Zet het project op "Afgerond" of verwijder eerst de koppelingen.'
      )
    }

    await prisma.project.delete({ where: { id } })
    log.info(`[projecten] Verwijderd: id ${id}`)
  }

  /** Koppelt items aan een project, of ontkoppelt ze met projectId null. */
  async koppel(input: KoppelProject): Promise<void> {
    await getDatabase().$transaction((tx) => koppelItems(tx, input))
    log.info(
      `[projecten] ${input.ids.length}x ${input.soort} → project ${input.projectId ?? 'geen'}`
    )
  }

  /** Alle facturen, offertes en uitgaven in compacte vorm, voor de koppellijsten. */
  async getKoppelbaar(): Promise<Koppelbaar> {
    const prisma = getDatabase()
    const project = { select: { naam: true } }
    const [facturen, offertes, uitgaven] = await Promise.all([
      prisma.factuur.findMany({ include: { klant: true, project }, orderBy: { datum: 'desc' } }),
      prisma.offerte.findMany({ include: { klant: true, project }, orderBy: { datum: 'desc' } }),
      prisma.transactie.findMany({
        where: { type: 'uitgave' },
        include: { project },
        orderBy: { datum: 'desc' }
      })
    ])

    return {
      factuur: facturen.map((f) => ({
        id: f.id,
        label: f.factuurNummer,
        klantNaam: klantDisplayNaam(f.klant),
        datum: f.datum.toISOString(),
        status: f.status,
        totaalExcl: f.totaalExcl,
        totaalIncl: f.totaalIncl,
        projectId: f.projectId,
        projectNaam: f.project?.naam ?? null
      })),
      offerte: offertes.map((o) => ({
        id: o.id,
        label: o.offerteNummer,
        klantNaam: klantDisplayNaam(o.klant),
        datum: o.datum.toISOString(),
        status: o.status,
        totaalExcl: o.totaalExcl,
        totaalIncl: o.totaalIncl,
        projectId: o.projectId,
        projectNaam: o.project?.naam ?? null
      })),
      uitgave: uitgaven.map((t) => ({
        id: t.id,
        label: t.omschrijving,
        klantNaam: null,
        datum: t.datum.toISOString(),
        status: null,
        totaalExcl: t.bedragExcl,
        totaalIncl: t.bedragIncl,
        projectId: t.projectId,
        projectNaam: t.project?.naam ?? null
      }))
    }
  }
}

export const projectenService = new ProjectenService()
