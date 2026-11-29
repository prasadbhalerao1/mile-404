// POST { id }: a visitor flags an entry. Enough different visitors take it down.
import { handle, type RegisterEnv } from '../../../src/register/server.ts'

export const onRequest = ({ request, env }: { request: Request; env: RegisterEnv }): Promise<Response> => handle(request, env, 'report')
