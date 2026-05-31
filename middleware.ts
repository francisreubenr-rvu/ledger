import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { addSecurityHeaders } from '@/lib/security-headers';

export async function middleware(request: NextRequest) {
  const response = await updateSession(request);
  return addSecurityHeaders(response);
}

export const config = {
  // run on everything except static assets
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
