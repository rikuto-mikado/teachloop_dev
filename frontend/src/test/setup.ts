import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { setLang } from '@/lib/i18n';

// The UI is Japanese first; jsdom reports en-US, so pin the language for the tests.
setLang('ja', false);

afterEach(() => {
  cleanup();
  localStorage.clear();
  setLang('ja', false);
});

// jsdom has no matchMedia; behave like a desktop with a mouse.
if (typeof (window as Partial<Window>).matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: query.includes('pointer: fine'),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
}

// jsdom does not implement window scrolling either (it would log "Not implemented").
window.scrollTo = () => {
  /* noop in tests; spy on it to assert */
};

// jsdom does not implement element scrolling.
if (typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = function scrollIntoView() {
    /* noop in tests; spy on it to assert */
  };
}
if (typeof Element.prototype.scrollTo !== 'function') {
  Element.prototype.scrollTo = function scrollTo() {
    /* noop in tests */
  };
}
