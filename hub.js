const siteList = document.querySelector("#site-list");
const emptyState = document.querySelector("#empty-state");

chrome.runtime.sendMessage({ type: "GET_STATE" }).then(({ state }) => {
  if (!state.sites.length) {
    emptyState.hidden = false;
    return;
  }

  for (const site of state.sites) {
    const link = document.createElement("a");
    link.className = "site-link";
    link.href = `https://${site}`;
    link.textContent = site;
    siteList.append(link);
  }
}).catch(() => {
  emptyState.hidden = false;
});

document.querySelector("#home").addEventListener("click", () => {
  window.location.reload();
});