// src/renderer/src/api/projecten.ts

import type { KoppelProject, ProjectCreate, ProjectUpdate } from '../../../shared/schemas'

export const projectenApi = {
  getOverzicht: () => window.api.getProjecten(),
  getById: (id: number) => window.api.getProject(id),
  create: (input: ProjectCreate) => window.api.createProject(input),
  update: (input: ProjectUpdate) => window.api.updateProject(input),
  delete: (id: number) => window.api.deleteProject(id),
  koppel: (input: KoppelProject) => window.api.koppelAanProject(input),
  getKoppelbaar: () => window.api.getKoppelbaar()
}
