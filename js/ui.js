/** AFTERGLOW — ui.js : tiny shared UI helpers. */
let timer = 0;
export function toast(message, ms = 4500) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), ms);
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
