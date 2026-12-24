const enabledInput = document.querySelector("#enabled");
const statusLabel = document.querySelector("#status");
const remainingLabel = document.querySelector("#remaining");
const summary = document.querySelector("#summary");
let guardianState = null;

function formatTime(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function renderStatus() {
  if (!guardianState) return;
  const activeElapsed = guardianState.elapsedMs + (guardianState.activeSince ? Date.now() - guardianState.activeSince : 0);
  const remainingMs = guardianState.durationMinutes * 60_000 - activeElapsed;
  statusLabel.textContent = !guardianState.enabled
    ? "Timer dinonaktifkan"
    : guardianState.activeSince
      ? "Timer sedang berjalan"
      : "Menunggu situs game dibuka";
  remainingLabel.textContent = guardianState.enabled ? formatTime(remainingMs) : "OFF";
  summary.textContent = `${guardianState.sites.length} situs dipantau · batas ${guardianState.durationMinutes} menit per sesi`;
}

async function loadSettings() {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  guardianState = response.state;
  enabledInput.checked = guardianState.enabled;
  renderStatus();
}

enabledInput.addEventListener("change", async () => {
  const response = await chrome.runtime.sendMessage({
    type: "SET_ENABLED",
    enabled: enabledInput.checked
  });
  guardianState = response.state;
  renderStatus();
});

document.querySelector("#manage").addEventListener("click", () => chrome.runtime.openOptionsPage());

loadSettings().catch(() => {
  statusLabel.textContent = "Tidak dapat memuat pengaturan";
});
setInterval(renderStatus, 1000);