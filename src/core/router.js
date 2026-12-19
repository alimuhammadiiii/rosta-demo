// Minimal hash router: "#/products/12?tab=stock" → route + params + query.
// Hash routing keeps GitHub Pages deployment free of any server rewrite rules.

const routes = [];
let handler = null;
let current = null;

function compile(pattern) {
  const keys = [];
  const source = pattern
    .replace(/\/:(\w+)/g, (_, key) => {
      keys.push(key);
      return '/([^/]+)';
    })
    .replace(/\*/g, '(.*)');
  return { regex: new RegExp(`^${source}/?$`), keys };
}

/** Registers a route; `loader` is () => import(module) and must resolve to { default: { render } }. */
export function route(pattern, loader, meta = {}) {
  routes.push({ pattern, loader, meta, ...compile(pattern) });
}

export function match(path) {
  for (const r of routes) {
    const m = r.regex.exec(path);
    if (!m) continue;
    const params = {};
    r.keys.forEach((key, i) => (params[key] = decodeURIComponent(m[i + 1])));
    return { ...r, params };
  }
  return null;
}

function resolve() {
  const raw = location.hash.slice(1) || '/';
  const [path, queryString = ''] = raw.replace(/^(?!\/)/, '/').split('?');
  const query = Object.fromEntries(new URLSearchParams(queryString));
  const matched = match(path);
  current = { path, query, route: matched, params: matched ? matched.params : {} };
  if (handler) handler(current);
}

/** Starts listening and resolves the current location. */
export function start(onRoute) {
  handler = onRoute;
  window.addEventListener('hashchange', resolve);
  resolve();
}

/** Programmatic navigation. A leading "#" in `path` is tolerated. */
export function navigate(path, { replace = false } = {}) {
  const clean = String(path).replace(/^#/, '');
  const target = `#${clean}`;
  if (replace) location.replace(target);
  else if (location.hash === target) resolve();
  else location.hash = target;
}

/** Updates the query string in the URL without scrolling or re-rendering (filters, tabs…). */
export function replaceQuery(path, query) {
  const qs = new URLSearchParams(query).toString();
  history.replaceState(null, '', `#${path}${qs ? `?${qs}` : ''}`);
  if (current) current.query = { ...query };
}

export const currentRoute = () => current;
