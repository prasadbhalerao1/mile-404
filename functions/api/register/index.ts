// GET the latest register entries, POST a new one, DELETE one (operator only).
import { handle, type RegisterEnv } from '../../../src/register/server.ts'

export const onRequest = ({ request, env }: { request: Request; env: RegisterEnv }): Promise<Response> => handle(request, env, 'entries')
