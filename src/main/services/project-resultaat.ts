// src/main/services/project-resultaat.ts

import { OMZET_STATUSSEN, OPENSTAAND_STATUSSEN } from '../../shared/constants'
import type { ProjectResultaat } from '../../shared/types'

interface FactuurBedragen {
  status: string
  totaalExcl: number
  totaalIncl: number
}

interface TransactieBedragen {
  type: string
  bedragExcl: number
  bedragIncl: number
}

/** Convert euro (DB) naar cents (transport). Round-safe. */
export function toCents(euro: number): number {
  return Math.round(euro * 100 + Number.EPSILON * Math.abs(euro * 100))
}

/**
 * Resultaat van één project, in cents.
 *
 * Omzet komt alleen uit facturen, net als bij Cashflow en Belasting. Een
 * verstuurde factuur maakt zelf ook inkomst-transacties aan; die meetellen zou
 * de omzet verdubbelen.
 */
export function berekenProjectResultaat(
  facturen: FactuurBedragen[],
  transacties: TransactieBedragen[]
): ProjectResultaat {
  const omzet = { excl: 0, incl: 0 }
  const openstaand = { excl: 0, incl: 0 }
  const uitgaven = { excl: 0, incl: 0 }

  for (const f of facturen) {
    const excl = toCents(f.totaalExcl)
    const incl = toCents(f.totaalIncl)
    if ((OMZET_STATUSSEN as readonly string[]).includes(f.status)) {
      omzet.excl += excl
      omzet.incl += incl
    }
    if ((OPENSTAAND_STATUSSEN as readonly string[]).includes(f.status)) {
      openstaand.excl += excl
      openstaand.incl += incl
    }
  }

  for (const t of transacties) {
    if (t.type !== 'uitgave') continue
    uitgaven.excl += toCents(t.bedragExcl)
    uitgaven.incl += toCents(t.bedragIncl)
  }

  return {
    omzet,
    openstaand,
    uitgaven,
    winst: { excl: omzet.excl - uitgaven.excl, incl: omzet.incl - uitgaven.incl }
  }
}
