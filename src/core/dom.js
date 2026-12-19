// Tiny DOM helpers used by every component: string templates + event delegation.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes user/data values before they are placed in HTML. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Creates an element from an HTML string. */
export function el(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

export const qs = (root, selector) => root.querySelector(selector);
export const qsa = (root, selector) => Array.from(root.querySelectorAll(selector));

/** Delegated listener: runs `handler(e, closestMatch)` when the event bubbles from `selector`. */
export function on(root, type, selector, handler) {
  const listener = (e) => {
    const target = e.target instanceof Element ? e.target.closest(selector) : null;
    if (target && root.contains(target)) handler(e, target);
  };
  root.addEventListener(type, listener);
  return () => root.removeEventListener(type, listener);
}

/** Wires `[data-action="name"]` clicks to `actions.name(e, element)`. */
export function bindActions(root, actions) {
  return on(root, 'click', '[data-action]', (e, target) => {
    if (target.closest('[disabled]')) return;
    const fn = actions[target.dataset.action];
    if (fn) fn(e, target);
  });
}

/** Removes all children of a node. */
export const clear = (node) => {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
};
