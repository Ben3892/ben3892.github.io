(() => {
  const controls = document.querySelector('.exp-controls');
  if (!controls) return;
  const cards = Array.from(document.querySelectorAll('.project-grid .project-card'));
  const topics = new Set(cards.map(card => card.dataset.topic).filter(Boolean));
  if (!topics.size) return;
  const count = controls.querySelector('[role="status"]');
  for (const topic of topics) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = topic;
    button.dataset.topic = topic;
    button.setAttribute('aria-pressed', 'false');
    controls.insertBefore(button, count);
  }
  function select(button) {
    const topic = button.dataset.topic;
    controls.querySelectorAll('button').forEach(item => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    for (const card of cards) card.hidden = !!topic && card.dataset.topic !== topic;
    count.textContent = cards.filter(card => !card.hidden).length + ' 个项目';
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) select(button);
  });
  select(controls.querySelector('button'));
  controls.hidden = false;
})();
