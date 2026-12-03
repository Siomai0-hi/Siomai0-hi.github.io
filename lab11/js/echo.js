const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = text => text.replace(/[&<>"']/g, ch => entities[ch]);

export function debounce(fn, delay = 180) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function showEcho(element, query, count) {
  element.textContent = query ? `«${query}» хайлтад ${count} зураг олдлоо.` : `${count} зураг`;
}
