import { useEffect, useLayoutEffect, useState, type Dispatch, type MouseEvent, type SetStateAction } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';

/** How long a page may keep loading before Back stops holding its scroll position. */
const RESTORE_WINDOW_MS = 10_000;

const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/*
 * What Back needs, per history entry. Memory only: a full page reload starts fresh.
 */
const scrollPositions = new Map<string, number>();
const listState = new Map<string, unknown>();
/** Page path by position in the browser history (React Router numbers its entries in `history.state.idx`). */
const visitedPaths = new Map<number, string>();

function historyIndex(): number {
  return (window.history.state as { idx?: number } | null)?.idx ?? 0;
}

/**
 * Opens a page at the top when a link is followed, and where it was left on Back/Forward. The position is held while
 * the page's data loads, until the admin scrolls or clicks. Used once, in the layout.
 */
export function useScrollPosition(): void {
  const { key, pathname } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    // The browser restores before the list has loaded, so it is done here instead.
    window.history.scrollRestoration = 'manual';
    visitedPaths.set(historyIndex(), pathname);

    let holding = false;
    const target = navigationType === 'POP' ? scrollPositions.get(key) : 0;
    const apply = () => window.scrollTo(0, target ?? 0);
    const observer = new ResizeObserver(apply);
    const stopHolding = () => {
      holding = false;
      observer.disconnect();
    };
    const timer = window.setTimeout(stopHolding, RESTORE_WINDOW_MS);
    const recordPosition = () => {
      if (!holding) scrollPositions.set(key, window.scrollY);
    };

    if (target !== undefined) apply();
    if (target) {
      holding = true;
      observer.observe(document.body);
    }
    window.addEventListener('scroll', recordPosition, { passive: true });
    USER_INPUT_EVENTS.forEach((name) => window.addEventListener(name, stopHolding, { passive: true }));

    return () => {
      stopHolding();
      window.clearTimeout(timer);
      window.removeEventListener('scroll', recordPosition);
      USER_INPUT_EVENTS.forEach((name) => window.removeEventListener(name, stopHolding));
    };
  }, [key, pathname, navigationType]);
}

/** `useState` for a list's page number and filters, which are still there when the admin comes Back to the list. */
export function useRememberedState<T>(name: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const { key } = useLocation();
  const id = `${key}:${name}`;
  const [value, setValue] = useState<T>(() => (listState.has(id) ? (listState.get(id) as T) : initial));

  useEffect(() => {
    listState.set(id, value);
  }, [id, value]);

  return [value, setValue];
}

/**
 * Moves to the last page when the current one no longer exists, e.g. on coming Back after approving the only item on
 * it. Without this the list would look empty.
 */
export function usePageInRange(page: number, lastPage: number | undefined, setPage: (page: number) => void): void {
  useEffect(() => {
    if (lastPage !== undefined && page > Math.max(1, lastPage)) {
      setPage(Math.max(1, lastPage));
    }
  }, [page, lastPage, setPage]);
}

/**
 * Click handler for "Back to list" links and buttons: a real Back when the list is the page the admin came from, so it
 * keeps its page, filters and scroll position; otherwise it opens the list.
 */
export function useBackTo(listPath: string): (event?: MouseEvent) => void {
  const navigate = useNavigate();

  return (event) => {
    if (event && (event.ctrlKey || event.metaKey || event.shiftKey)) return;
    event?.preventDefault();
    if (visitedPaths.get(historyIndex() - 1) === listPath) {
      navigate(-1);
    } else {
      navigate(listPath);
    }
  };
}
