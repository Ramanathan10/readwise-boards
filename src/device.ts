/** Phones kill a tab that uses too much memory, so they get the lighter CPU runtime and smaller batches. */
export const isPhone =
  typeof navigator !== 'undefined' &&
  (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

/** Add ?gpu to the address to try the GPU runtime on a phone: faster, but it may run out of memory. */
export const tryGpu = typeof location !== 'undefined' && new URLSearchParams(location.search).has('gpu')
