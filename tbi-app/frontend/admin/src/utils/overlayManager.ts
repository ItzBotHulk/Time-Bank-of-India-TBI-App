let activeOverlayCount = 0;
let previousOverflow = '';

export function lockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  if (activeOverlayCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  activeOverlayCount++;
}

export function unlockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  activeOverlayCount = Math.max(0, activeOverlayCount - 1);
  if (activeOverlayCount === 0) {
    document.body.style.overflow = previousOverflow || '';
  }
}
