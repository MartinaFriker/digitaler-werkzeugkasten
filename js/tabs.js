// Index tabs below the banner: each tab shows its own panel.
// The address remembers the tab (e.g. /#organisation), so a tab can be linked and survives a reload.
(() => {
  const list = document.querySelector('.tabs');
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const nameOf = (tab) => tab.id.replace('tab-', '');

  function show(tab) {
    for (const other of tabs) {
      const on = other === tab;
      other.setAttribute('aria-selected', String(on));
      other.tabIndex = on ? 0 : -1;
      document.getElementById(other.getAttribute('aria-controls')).hidden = !on;
    }
  }

  function choose(tab) {
    show(tab);
    history.replaceState(history.state, '', tab === tabs[0] ? location.pathname + location.search : `#${nameOf(tab)}`);
  }

  const fromAddress = () => show(tabs.find((tab) => `#${nameOf(tab)}` === location.hash) ?? tabs[0]);

  list.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) choose(tab);
  });

  list.addEventListener('keydown', (event) => {
    const now = tabs.indexOf(event.target);
    const last = tabs.length - 1;
    const next = { ArrowRight: now === last ? 0 : now + 1, ArrowLeft: now === 0 ? last : now - 1, Home: 0, End: last }[event.key];
    if (now < 0 || next === undefined) return;
    event.preventDefault();
    choose(tabs[next]);
    tabs[next].focus();
  });

  window.addEventListener('hashchange', fromAddress);
  fromAddress();
  list.hidden = false;
})();
