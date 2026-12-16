import { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, Root } from 'react-dom/client';

const roots = new WeakMap<Element, Root>();

/**
 * Renders `element` into `container` (React 18 replacement of `ReactDOM.render`).
 *
 * - Synchronous: callers tell the main process to show the window right after
 *   rendering, and `ReactDOM.render` used to commit synchronously, so the first
 *   paint must not be left to the scheduler (it would flash an empty window).
 * - The root is created once per container, so a hot reload re-renders into the
 *   existing root instead of creating a second one.
 */
export default function renderRoot(element: ReactNode, container: Element | null): void {
  if (!container) {
    throw new Error('renderRoot: container element not found');
  }

  let root = roots.get(container);
  if (!root) {
    root = createRoot(container);
    roots.set(container, root);
  }

  const currentRoot = root;
  flushSync(() => currentRoot.render(element));
}
