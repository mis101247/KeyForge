import { NextResponse } from 'next/server';

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function okList<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): NextResponse {
  return NextResponse.json({
    data: items,
    pagination: { total, page, limit },
  });
}

export function notFound(message = 'Resource not found'): NextResponse {
  return NextResponse.json({ error: message, code: 'NOT_FOUND' }, { status: 404 });
}

export function badRequest(message: string, code = 'BAD_REQUEST'): NextResponse {
  return NextResponse.json({ error: message, code }, { status: 400 });
}

export function serverError(message = 'Unexpected server error'): NextResponse {
  return NextResponse.json({ error: message, code: 'INTERNAL_ERROR' }, { status: 500 });
}
