// src/renderer/src/api/projecten.ts

import type { ProjectInput, ProjectUpdate } from '../../../shared/schemas'

export const projectenApi = {
  getOverzicht: () => window.api.getProjecten(),
  getById: (id: number) => window.api.getProject(id),
  create: (input: ProjectInput) => window.api.createProject(input),
  update: (input: ProjectUpdate) => window.api.updateProject(input),
  delete: (id: number) => window.api.deleteProject(id),
  koppelFactuur: (factuurId: number, projectId: number | null) =>
    window.api.koppelFactuurAanProject(factuurId, projectId)
}
