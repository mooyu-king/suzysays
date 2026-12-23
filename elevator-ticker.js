document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('[data-elg-pause]');
  if (!button) return;
  const paused = button.closest('.elg-news').toggleAttribute('data-paused');
  const text = paused ? 'Resume updates' : 'Pause updates';
  button.setAttribute('aria-label', text);
  button.setAttribute('aria-pressed', String(paused));
  button.title = text;
  button.firstElementChild.textContent = paused ? '\u25B6' : '\u2161';
});
