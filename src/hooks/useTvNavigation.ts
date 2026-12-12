import { useEffect } from 'react';

type Direction = 'up' | 'down' | 'left' | 'right';

interface UseTvNavigationOptions {
  scopeSelector: string;
  enabled?: boolean;
  onBack?: () => void;
  onActivity?: () => void;
  /** Optional custom handler when slideshow HUD is hidden */
  interceptArrow?: (dir: Direction) => boolean;
}

function getFocusableElements(scopeSelector: string): HTMLElement[] {
  const scope = document.querySelector(scopeSelector) || document.body;
  const nodes = Array.from(scope.querySelectorAll<HTMLElement>('[data-tv-focusable="true"]'));
  return nodes.filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function findNextElement(current: HTMLElement | null, candidates: HTMLElement[], dir: Direction): HTMLElement | null {
  if (candidates.length === 0) return null;
  if (!current || !candidates.includes(current)) {
    return candidates[0];
  }

  const from = current.getBoundingClientRect();
  const fromCx = from.left + from.width / 2;
  const fromCy = from.top + from.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === current) continue;
    const to = el.getBoundingClientRect();
    const toCx = to.left + to.width / 2;
    const toCy = to.top + to.height / 2;

    const dx = toCx - fromCx;
    const dy = toCy - fromCy;

    let valid = false;
    let primaryDist = 0;
    let crossDist = 0;

    if (dir === 'right') {
      valid = dx > 8;
      primaryDist = dx;
      crossDist = Math.abs(dy);
    } else if (dir === 'left') {
      valid = dx < -8;
      primaryDist = -dx;
      crossDist = Math.abs(dy);
    } else if (dir === 'down') {
      valid = dy > 8;
      primaryDist = dy;
      crossDist = Math.abs(dx);
    } else if (dir === 'up') {
      valid = dy < -8;
      primaryDist = -dy;
      crossDist = Math.abs(dx);
    }

    if (!valid) continue;

    // Weight cross-axis distance heavier so row/column alignment feels natural on a TV grid
    const score = primaryDist + crossDist * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

export function clearTvFocusMarks() {
  document.querySelectorAll('.tv-focused').forEach((node) => node.classList.remove('tv-focused'));
}

export function focusTvElement(el: HTMLElement | null) {
  if (!el) return;
  clearTvFocusMarks();
  el.classList.add('tv-focused');
  el.focus({ preventScroll: false });
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
}

export function useTvNavigation({
  scopeSelector,
  enabled = true,
  onBack,
  onActivity,
  interceptArrow,
}: UseTvNavigationOptions) {
  useEffect(() => {
    if (!enabled) return;

    const handlePointerDown = () => {
      clearTvFocusMarks();
      onActivity?.();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      onActivity?.();

      const active = document.activeElement as HTMLElement | null;
      const isTextInput =
        active instanceof HTMLInputElement &&
        active.type !== 'range' &&
        active.type !== 'checkbox' &&
        active.type !== 'button' &&
        active.type !== 'submit';
      const isTextArea = active instanceof HTMLTextAreaElement;
      const isRangeInput = active instanceof HTMLInputElement && active.type === 'range';

      // Back / Escape support (also Android TV GoBack / BrowserBack)
      if (
        e.key === 'Escape' ||
        e.key === 'GoBack' ||
        e.key === 'BrowserBack' ||
        (e.key === 'Backspace' && !isTextInput && !isTextArea)
      ) {
        if (onBack) {
          e.preventDefault();
          onBack();
        }
        return;
      }

      const dirMap: Record<string, Direction> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      };

      const dir = dirMap[e.key];
      if (dir) {
        // Inside text fields, let Left/Right move the text caret; Up/Down exits the field
        if ((isTextInput || isTextArea) && (dir === 'left' || dir === 'right')) {
          return;
        }
        // Inside range sliders, let Left/Right adjust volume; Up/Down exits the slider
        if (isRangeInput && (dir === 'left' || dir === 'right')) {
          return;
        }

        if (interceptArrow && interceptArrow(dir)) {
          e.preventDefault();
          return;
        }

        e.preventDefault();
        const candidates = getFocusableElements(scopeSelector);
        const next = findNextElement(active, candidates, dir);
        if (next) {
          focusTvElement(next);
        } else if (!active || !candidates.includes(active)) {
          focusTvElement(candidates[0] || null);
        }
        return;
      }

      if (e.key === 'Enter' && active) {
        if (active.getAttribute('data-tv-focusable') === 'true') {
          const tag = active.tagName.toLowerCase();
          if (tag !== 'button' && tag !== 'a' && tag !== 'input' && tag !== 'textarea') {
            e.preventDefault();
            active.click();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [scopeSelector, enabled, onBack, onActivity, interceptArrow]);
}
