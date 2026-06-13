export function ok(data, meta = null) {
  const body = { success: true, data }
  if (meta) body.meta = meta
  return Response.json(body)
}

export function created(data) {
  return Response.json({ success: true, data }, { status: 201 })
}

export function err(status, code, message, field = null) {
  return Response.json(
    { success: false, error: { code, message, field } },
    { status }
  )
}

export function unauthorized() {
  return err(401, 'UNAUTHORIZED', 'Não autenticado')
}

export function forbidden() {
  return err(403, 'FORBIDDEN', 'Sem permissão para esta ação')
}

export function notFound(resource = 'Recurso') {
  return err(404, 'NOT_FOUND', `${resource} não encontrado`)
}

export function validationError(zodError) {
  const first = zodError.errors[0]
  return err(422, 'VALIDATION_ERROR', first.message, first.path[0] ?? null)
}

export function rateLimited(retryAfter = 60) {
  return Response.json(
    { success: false, error: { code: 'RATE_LIMITED', message: 'Muitas tentativas. Tente novamente mais tarde.' } },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  )
}

export function getIP(request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'unknown'
  )
}

export function isAdmin(session) {
  return session?.user?.roles?.some(r => r.name === 'admin' || r.permissions?.includes('*'))
}
