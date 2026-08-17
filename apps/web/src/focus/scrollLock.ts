/**
 * Prevent document scrolling / pull-to-refresh during play.
 * Does not persist game state.
 */
export function lockPageScroll(target: HTMLElement): () => void {
  const previousOverflow = target.style.overflow;
  const previousOverscroll = target.style.overscrollBehavior;
  target.style.overflow = "hidden";
  target.style.overscrollBehavior = "none";

  const onTouchMove = (event: TouchEvent) => {
    const node = event.target;
    if (!(node instanceof Element)) {
      event.preventDefault();
      return;
    }
    if (node.closest("[data-allow-scroll='true']")) {
      return;
    }
    event.preventDefault();
  };

  const onWheel = (event: WheelEvent) => {
    const node = event.target;
    if (node instanceof Element && node.closest("[data-allow-scroll='true']")) {
      return;
    }
    event.preventDefault();
  };

  document.addEventListener("touchmove", onTouchMove, { passive: false });
  document.addEventListener("wheel", onWheel, { passive: false });

  return () => {
    target.style.overflow = previousOverflow;
    target.style.overscrollBehavior = previousOverscroll;
    document.removeEventListener("touchmove", onTouchMove);
    document.removeEventListener("wheel", onWheel);
  };
}

/** Fullscreen is optional chrome. Game resume must not depend on it. */
export async function requestOptionalFullscreen(element: HTMLElement): Promise<boolean> {
  if (!element.requestFullscreen) {
    return false;
  }
  try {
    await element.requestFullscreen();
    return true;
  } catch {
    return false;
  }
}

export async function exitOptionalFullscreen(): Promise<void> {
  if (document.fullscreenElement && document.exitFullscreen) {
    await document.exitFullscreen().catch(() => undefined);
  }
}
