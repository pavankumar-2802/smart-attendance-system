// SPA Router - Hash-based routing
class Router {
  constructor() {
    this.routes = {};
    this.currentRoute = null;
    this.guards = [];
    this.onRouteChange = null;
    window.addEventListener('hashchange', () => this.resolve());
  }

  add(path, handler, meta = {}) {
    this.routes[path] = { handler, meta };
    return this;
  }

  guard(fn) {
    this.guards.push(fn);
    return this;
  }

  navigate(path) {
    window.location.hash = path;
  }

  getPath() {
    return window.location.hash.slice(1) || '/login';
  }

  async resolve() {
    const path = this.getPath();
    const route = this.routes[path];

    if (!route) {
      this.navigate('/login');
      return;
    }

    for (const guard of this.guards) {
      const result = await guard(path, route.meta);
      if (result === false) return;
      if (typeof result === 'string') { this.navigate(result); return; }
    }

    this.currentRoute = path;
    if (this.onRouteChange) this.onRouteChange(path, route);
    route.handler();
  }

  start() {
    this.resolve();
  }
}

export const router = new Router();
