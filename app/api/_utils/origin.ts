// True only when the request proves it comes from our own site.
//
// The browser sets Origin itself and page scripts cannot change it, so another
// site cannot pretend to be us. We compare it with the Host of the same
// request instead of a fixed list, so production, preview deployments and
// localhost all work without configuration.
//
// Everything else is refused, including "Origin: null" (sandboxed iframes), a
// missing Host and a missing Origin. Browsers send Origin with every POST,
// PATCH, PUT and DELETE, so our own pages always pass.
//
// Do not use this for GET: browsers usually leave Origin out of same-origin
// GET requests, so our own pages would be refused.
export function isOwnOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null) return false;

  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}
