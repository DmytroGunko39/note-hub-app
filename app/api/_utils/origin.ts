// True when the request carries an Origin header that is not our own site.
//
// The browser sets Origin itself and page scripts cannot change it, so another
// site cannot pretend to be us. We compare it with the Host of the same
// request instead of a fixed list, so production, preview deployments and
// localhost all work without configuration.
//
// Anything we cannot match counts as foreign, including "Origin: null"
// (sandboxed iframes) and a missing Host.
//
// A missing Origin is NOT treated as foreign here.
export function hasForeignOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null) return false;

  try {
    return new URL(origin).host !== request.headers.get('host');
  } catch {
    return true;
  }
}
