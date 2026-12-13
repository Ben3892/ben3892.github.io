(() => {
  const boards = document.querySelectorAll('[data-evidence-board]');
  if (!boards.length) return;

  for (const board of boards) {
    if (board.dataset.enhanced === 'true') continue;
    const tablist = board.querySelector('[role="tablist"]');
    const tabs = Array.from(board.querySelectorAll('[role="tab"][data-evidence-tab]'));
    const panels = Array.from(board.querySelectorAll('[role="tabpanel"][data-evidence-panel]'));
    if (!tablist || !tabs.length || !panels.length) continue;

    function activate(tabId, shouldFocus) {
      const targetTab = tabs.find(tab => tab.dataset.evidenceTab === tabId) || tabs[0];
      const activeId = targetTab.dataset.evidenceTab;
      for (const tab of tabs) {
        const selected = tab === targetTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      }
      for (const panel of panels) {
        panel.hidden = panel.dataset.evidencePanel !== activeId;
      }
      if (shouldFocus) targetTab.focus();
    }

    function fromHash() {
      const hash = window.location.hash || '';
      if (!hash.startsWith('#evidence-')) return '';
      const candidate = hash.slice('#evidence-'.length);
      return tabs.some(tab => tab.dataset.evidenceTab === candidate) ? candidate : '';
    }

    tablist.addEventListener('click', event => {
      const tab = event.target.closest('[role="tab"][data-evidence-tab]');
      if (!tab || !tablist.contains(tab)) return;
      activate(tab.dataset.evidenceTab, false);
    });

    tablist.addEventListener('keydown', event => {
      const current = event.target.closest('[role="tab"][data-evidence-tab]');
      if (!current) return;
      const index = tabs.indexOf(current);
      if (index === -1) return;

      let nextIndex = -1;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        nextIndex = (index + 1) % tabs.length;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        nextIndex = (index - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      }
      if (nextIndex === -1) return;

      event.preventDefault();
      activate(tabs[nextIndex].dataset.evidenceTab, true);
    });

    window.addEventListener('hashchange', () => {
      const target = fromHash();
      if (target) activate(target, false);
    });

    tablist.hidden = false;
    board.dataset.enhanced = 'true';
    activate(fromHash() || tabs[0].dataset.evidenceTab, false);
  }
})();
