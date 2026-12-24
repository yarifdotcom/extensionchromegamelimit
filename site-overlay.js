(() => {
  if (window.__gameTimeGuardianOverlay) return;
  window.__gameTimeGuardianOverlay = true;

  const host = document.createElement("div");
  host.setAttribute("data-game-time-guardian", "");
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { all: initial; position: fixed; z-index: 2147483647; top: 12px; right: 12px; font-family: Arial, sans-serif; }
      :host([hidden]) { display: none !important; }
      .notice { display: flex; align-items: center; gap: 10px; max-width: min(360px, calc(100vw - 24px)); padding: 10px 13px; border: 1px solid #3c7268; border-left: 4px solid #e8a55e; border-radius: 5px; color: #f3f6f2; background: #183a35; box-shadow: 0 4px 18px #12292345; }
      .mark { display: grid; width: 25px; height: 25px; flex: 0 0 auto; place-items: center; border: 1px solid #74958b; border-radius: 4px; color: #f1b66f; font-size: 9px; font-weight: 700; }
      .copy { min-width: 0; }
      .label { display: block; color: #d3e2dc; font-size: 11px; line-height: 1.25; }
      .timer { display: block; margin-top: 3px; color: #fff; font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; }
      @media (max-width: 420px) { :host { top: 8px; right: 8px; } .notice { padding: 8px 10px; } }
    </style>
    <div class="notice" role="status" aria-live="polite">
      <span class="mark" aria-hidden="true">GT</span>
      <span class="copy"><span class="label">Situs ini masuk batas waktu</span><strong class="timer">--:-- tersisa</strong></span>
    </div>`;
  document.documentElement.append(host);

  const timer = shadow.querySelector(".timer");

  function formatTime(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")} tersisa`;
  }

  async function render() {
    const { guardianState: state } = await chrome.storage.local.get("guardianState");
    if (!state?.enabled) {
      host.hidden = true;
      return;
    }
    const hostname = location.hostname.toLowerCase();
    const monitored = state.sites.some((site) => hostname === site || hostname.endsWith(`.${site}`));
    if (!monitored) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    const elapsed = state.elapsedMs + (state.activeSince ? Math.max(0, Date.now() - state.activeSince) : 0);
    timer.textContent = formatTime(state.durationMinutes * 60_000 - elapsed);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.guardianState) render();
  });
  render();
  setInterval(render, 1000);
})();