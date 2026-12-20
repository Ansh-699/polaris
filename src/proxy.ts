import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isAiRoute = createRouteMatcher([
  '/api/messages(.*)',
  '/api/projects/create-with-prompt',
  '/api/suggestion',
  '/api/quick-edit',
]);

export default clerkMiddleware((_, request) => {
  if (!process.env.ANTHROPIC_API_KEY && isAiRoute(request)) {
    return Response.json({ error: 'AI features are disabled' }, { status: 503 });
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};