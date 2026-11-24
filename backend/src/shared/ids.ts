import { randomBytes } from 'node:crypto'
import { nanoid } from 'nanoid'

export const createId = () => nanoid(12)
export const createWorkspaceKey = () => randomBytes(24).toString('base64url')
