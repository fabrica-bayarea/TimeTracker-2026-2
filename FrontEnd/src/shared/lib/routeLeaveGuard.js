let activeGuard = null;
let allowedDestination = null;

export function registerRouteLeaveGuard(guard) {
  activeGuard = guard;
  return () => {
    if (activeGuard === guard) activeGuard = null;
  };
}

export function canLeaveRoute() {
  return !activeGuard || activeGuard();
}

export function allowRouteLeaveTo(route) {
  allowedDestination = route;
}

export function canLeaveRouteTo(route) {
  const allowed = allowedDestination === route;
  allowedDestination = null;
  if (allowed) return true;
  return canLeaveRoute();
}
