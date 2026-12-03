export function wrapIndex(index, length) {
  return length > 0 ? ((index % length) + length) % length : -1;
}

export function tabIndexFromKey(key, index, length) {
  switch (key) {
    case "ArrowRight": return wrapIndex(index + 1, length);
    case "ArrowLeft": return wrapIndex(index - 1, length);
    case "Home": return 0;
    case "End": return length - 1;
    default: return null;
  }
}

export function filterByTab(photos, tab, liked) {
  if (tab === "liked") return photos.filter(photo => liked.has(photo.id));
  if (tab === "nature") return photos.filter(photo => photo.tags.includes("байгаль"));
  return [...photos];
}

export function bindTabs(tablist, panel, onSelect) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  function select(active) {
    for (const tab of tabs) {
      tab.setAttribute("aria-selected", String(tab === active));
      tab.tabIndex = tab === active ? 0 : -1;
    }
    panel.setAttribute("aria-labelledby", active.id);
    active.focus();
    onSelect(active.id);
  }
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", event => {
      const next = tabIndexFromKey(event.key, index, tabs.length);
      if (next === null) return;
      event.preventDefault();
      select(tabs[next]);
    });
  }
}
