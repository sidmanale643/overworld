import { useEffect, type RefObject } from 'react';

/**
 * Sets `--kb` on the page to the height of the on-screen keyboard, so the message box can sit on top of it.
 * Phones keep fixed elements behind the keyboard, so compare the fixed bottom edge (the probe) with what is visible.
 */
export function useKeyboardInset(page: RefObject<HTMLElement | null>, probe: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const update = () => {
      if (!page.current || !probe.current) return;
      const root = document.documentElement;
      const nearEnd = root.scrollHeight - root.clientHeight - window.scrollY < 240;
      // Pinch-zoom also shrinks what is visible, but it is not a keyboard.
      const hidden = view.scale < 1.05 ? Math.max(0, probe.current.getBoundingClientRect().bottom - view.offsetTop - view.height) : 0;
      const open = hidden > 80;
      const opened = open && !page.current.hasAttribute('data-keyboard');
      page.current.style.setProperty('--kb', `${Math.round(hidden)}px`);
      page.current.toggleAttribute('data-keyboard', open);
      // Keep the latest message in view when the keyboard takes its place.
      if (opened && nearEnd) window.scrollTo({ top: root.scrollHeight });
    };
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, [page, probe]);
}
