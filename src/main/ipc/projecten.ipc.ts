// src/main/ipc/projecten.ipc.ts

import { ipcMain } from 'electron'
import { z } from 'zod'

import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { KoppelProjectSchema, ProjectCreateSchema, ProjectUpdateSchema } from '../../shared/schemas'
import { projectenService } from '../services/projecten.service'

import { createHandler, validate } from './helpers'

export function registerProjectenHandlers(): void {
  ipcMain.handle(
    IPC_CHANNELS.PROJECTEN_GET_OVERZICHT,
    createHandler(async () => {
      return projectenService.getOverzicht()
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.PROJECTEN_GET_BY_ID,
    createHandler(async (_event, id: unknown) => {
      const validated = validate(z.number().int().positive(), id)
      return projectenService.getById(validated)
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.PROJECTEN_CREATE,
    createHandler(async (_event, data: unknown) => {
      const validated = validate(ProjectCreateSchema, data)
      return projectenService.create(validated)
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.PROJECTEN_UPDATE,
    createHandler(async (_event, data: unknown) => {
      const validated = validate(ProjectUpdateSchema, data)
      return projectenService.update(validated)
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.PROJECTEN_DELETE,
    createHandler(async (_event, id: unknown) => {
      const validated = validate(z.number().int().positive(), id)
      await projectenService.delete(validated)
      return true
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.PROJECTEN_KOPPEL,
    createHandler(async (_event, data: unknown) => {
      const validated = validate(KoppelProjectSchema, data)
      await projectenService.koppel(validated)
      return true
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.PROJECTEN_GET_KOPPELBAAR,
    createHandler(async () => {
      return projectenService.getKoppelbaar()
    })
  )
}
