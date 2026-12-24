/**
 * The page to open after signing in: the one the person was on, or the dashboard.
 * Only paths inside this site are accepted.
 */
export function getReturnPath(location) {
  const from = location.state?.from || new URLSearchParams(location.search).get('from');
  const isInside = typeof from === 'string' && /^\/(?![/\\])/.test(from);
  return isInside && !from.startsWith('/login') ? from : '/dashboard';
}
