(() => {
  const CANONICAL_TOPICS = ['训练目标', '数据与评测', '检索与系统'];
  const controlBars = document.querySelectorAll('.exp-controls');
  if (!controlBars.length) return;

  for (const controls of controlBars) {
    if (controls.dataset.filterBound === 'true') continue;
    const scope = controls.closest('[data-filter-scope]') || document;
    const projectCards = Array.from(scope.querySelectorAll('.project-grid .project-card'));
    const openSourceCards = Array.from(scope.querySelectorAll('.opensource-grid .opensource-card'));
    const matrixRows = Array.from(scope.querySelectorAll('[data-matrix-row]'));
    const allItems = [...projectCards, ...openSourceCards, ...matrixRows];

    const discovered = new Set(allItems.map(item => item.dataset.topic).filter(Boolean));
    if (!discovered.size) continue;

    const orderedTopics = [
      ...CANONICAL_TOPICS.filter(topic => discovered.has(topic)),
      ...Array.from(discovered).filter(topic => !CANONICAL_TOPICS.includes(topic))
    ];

    const count = controls.querySelector('[role="status"]');
    const activeLabels = Array.from(scope.querySelectorAll('[data-filter-active-label]'));
    const emptyNotices = Array.from(scope.querySelectorAll('[data-matrix-empty]'));
    const topicTriggers = Array.from(scope.querySelectorAll('[data-topic-trigger]'));

    for (const topic of orderedTopics) {
      const exists = Array.from(controls.querySelectorAll('button')).some(btn => btn.dataset.topic === topic);
      if (exists) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = topic;
      button.dataset.topic = topic;
      button.setAttribute('aria-pressed', 'false');
      controls.insertBefore(button, count);
    }

    for (const trigger of topicTriggers) {
      trigger.disabled = false;
    }

    let activeTopic = '';

    function select(topic) {
      activeTopic = topic || '';
      const buttons = controls.querySelectorAll('button');
      buttons.forEach(item => {
        const itemTopic = item.dataset.topic || '';
        item.setAttribute('aria-pressed', String(itemTopic === activeTopic));
      });

      for (const item of allItems) {
        item.hidden = !!activeTopic && item.dataset.topic !== activeTopic;
      }

      for (const trigger of topicTriggers) {
        const matched = !!activeTopic && trigger.dataset.topicTrigger === activeTopic;
        trigger.setAttribute('aria-pressed', String(matched));
      }

      for (const label of activeLabels) {
        label.textContent = activeTopic ? '当前方向：' + activeTopic : '全部方向';
      }

      const visibleProjects = projectCards.filter(card => !card.hidden).length;
      const visibleRepos = matrixRows.filter(row => !row.hidden).length;
      const visibleOsCards = openSourceCards.filter(card => !card.hidden).length;

      for (const notice of emptyNotices) {
        notice.hidden = visibleRepos > 0;
      }

      if (count) {
        if (projectCards.length && matrixRows.length) {
          count.textContent = `${visibleProjects} 个项目 · ${visibleRepos} 个开源仓库`;
        } else if (projectCards.length) {
          count.textContent = `${visibleProjects} 个项目`;
        } else if (matrixRows.length) {
          count.textContent = `${visibleRepos} 个开源仓库`;
        } else {
          count.textContent = `${visibleOsCards} 个开源仓库`;
        }
      }
    }

    controls.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button && controls.contains(button)) {
        select(button.dataset.topic || '');
      }
    });

    scope.addEventListener('click', event => {
      const trigger = event.target.closest('[data-topic-trigger]');
      if (!trigger || !scope.contains(trigger)) return;
      const targetTopic = trigger.dataset.topicTrigger || '';
      select(activeTopic === targetTopic ? '' : targetTopic);
    });

    controls.dataset.filterBound = 'true';
    select('');
    controls.hidden = false;
  }
})();
