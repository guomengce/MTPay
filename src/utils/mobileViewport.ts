/** Keep the mobile app shell inside the visible browser area. */
export function setupMobileViewport() {
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const syncViewport = () => {
    root.style.setProperty('--app-viewport-height', `${viewport?.height ?? window.innerHeight}px`);
    root.style.setProperty('--app-viewport-top', `${viewport?.offsetTop ?? 0}px`);
  };
  const preventPinch = (event: TouchEvent) => {
    if (event.touches.length > 1 && event.cancelable) event.preventDefault();
  };
  // iOS Safari can ignore the viewport meta zoom limits.
  const preventGesture = (event: Event) => {
    if (event.cancelable) event.preventDefault();
  };
  syncViewport();
  window.addEventListener('resize', syncViewport);
  viewport?.addEventListener('resize', syncViewport);
  viewport?.addEventListener('scroll', syncViewport);
  document.addEventListener('touchstart', preventPinch, { passive: false });
  document.addEventListener('touchmove', preventPinch, { passive: false });
  document.addEventListener('gesturestart', preventGesture, { passive: false });
  document.addEventListener('gesturechange', preventGesture, { passive: false });
  return () => {
    window.removeEventListener('resize', syncViewport);
    viewport?.removeEventListener('resize', syncViewport);
    viewport?.removeEventListener('scroll', syncViewport);
    document.removeEventListener('touchstart', preventPinch);
    document.removeEventListener('touchmove', preventPinch);
    document.removeEventListener('gesturestart', preventGesture);
    document.removeEventListener('gesturechange', preventGesture);
    root.style.removeProperty('--app-viewport-height');
    root.style.removeProperty('--app-viewport-top');
  };
}
