/**
 * Every modal surface (the auth dialog, the media lightbox, the web action menu) already carries this, so
 * one query tells a layer under it that something above owns Escape, without a cross-package registry.
 */
const MODAL_SELECTOR = '[aria-modal="true"]'

export function webModalOpen(): boolean {
  return typeof document !== "undefined" && document.querySelector(MODAL_SELECTOR) !== null
}
