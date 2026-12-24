const enabledInput = document.querySelector("#enabled");
const enabledLabel = document.querySelector("#enabled-label");
const durationInput = document.querySelector("#duration");
const maxDailySessionsInput = document.querySelector("#max-daily-sessions");
const dailySessionCount = document.querySelector("#daily-session-count");
const resetDailySessionsButton = document.querySelector("#reset-daily-sessions");
const newSiteInput = document.querySelector("#new-site");
const siteRows = document.querySelector("#site-rows");
const emptySites = document.querySelector("#empty-sites");
const siteFeedback = document.querySelector("#site-feedback");
const saveFeedback = document.querySelector("#save-feedback");
let sites = [];
let savedSnapshot = "";

function parseDomain(input) {
  const value = input.trim();
  if (!value) return null;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    if (!url.hostname.includes(".") || !["http:", "https:"].includes(url.protocol)) return null;
    return url.hostname.toLowerCase();
  } catch {
    return null;
  }
}

function currentSnapshot() {
  return JSON.stringify({
    enabled: enabledInput.checked,
    durationMinutes: Number(durationInput.value),
    maxDailySessions: Number(maxDailySessionsInput.value),
    sites
  });
}

function updateDailySessionCount(state) {
  dailySessionCount.textContent = `Hari ini: ${state.dailySessionCount} dari ${state.maxDailySessions} sesi`;
  resetDailySessionsButton.disabled = state.dailySessionCount === 0;
}

function updateDirtyState() {
  const dirty = currentSnapshot() !== savedSnapshot;
  saveFeedback.textContent = dirty ? "Ada perubahan yang belum disimpan" : "Semua perubahan tersimpan";
  document.querySelector("#save").disabled = !dirty;
}

function originPatterns(domainList) {
  return domainList.map((domain) => `*://*.${domain}/*`);
}

async function requestSiteAccess() {
  if (sites.length === 0) {
    siteFeedback.textContent = "Tambahkan setidaknya satu situs terlebih dahulu.";
    return false;
  }
  const granted = await chrome.permissions.request({ origins: originPatterns(sites) });
  if (!granted) {
    document.querySelector("#permission-status").textContent = "Izin ditolak. Timer tetap membatasi akses, tetapi banner sisa waktu tidak dapat tampil di halaman situs.";
    return false;
  }
  document.querySelector("#permission-status").textContent = enabledInput.checked
    ? "Banner timer aktif pada situs yang terdaftar."
    : "Izin tersimpan; banner akan muncul saat perlindungan diaktifkan.";
  await chrome.runtime.sendMessage({ type: "REFRESH_OVERLAYS" });
  return true;
}

function renderSites() {
  siteRows.replaceChildren();
  emptySites.hidden = sites.length > 0;
  for (const [index, site] of sites.entries()) {
    const row = document.createElement("tr");
    const domainCell = document.createElement("td");
    const domain = document.createElement("strong");
    domain.className = "domain-name";
    domain.textContent = site;
    domainCell.append(domain);

    const coverageCell = document.createElement("td");
    const coverage = document.createElement("span");
    coverage.className = "coverage-label";
    coverage.textContent = `Termasuk subdomain · ${site}`;
    coverageCell.append(coverage);

    const actionCell = document.createElement("td");
    actionCell.className = "action-cell";
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-button";
    removeButton.setAttribute("aria-label", `Hapus ${site}`);
    removeButton.title = `Hapus ${site}`;
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => {
      sites.splice(index, 1);
      renderSites();
      updateSummary();
      updateDirtyState();
    });
    actionCell.append(removeButton);
    row.append(domainCell, coverageCell, actionCell);
    siteRows.append(row);
  }
  document.querySelector("#overview-sites").textContent = String(sites.length).padStart(2, "0");
}

function updateSummary() {
  document.querySelector("#overview-duration").textContent = `${durationInput.value} menit`;
  document.querySelector("#overview-status").textContent = enabledInput.checked ? "Aktif" : "Nonaktif";
  enabledLabel.textContent = enabledInput.checked ? "Aktif" : "Nonaktif";
}

async function loadAdminSettings() {
  const { state } = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  sites = [...state.sites];
  enabledInput.checked = state.enabled;
  durationInput.value = String(state.durationMinutes);
  maxDailySessionsInput.value = String(state.maxDailySessions);
  renderSites();
  updateSummary();
  updateDailySessionCount(state);
  savedSnapshot = currentSnapshot();
  updateDirtyState();
  const hasAccess = sites.length > 0 && await chrome.permissions.contains({ origins: originPatterns(sites) });
  document.querySelector("#permission-status").textContent = hasAccess
    ? state.enabled
      ? "Banner timer aktif pada situs yang terdaftar."
      : "Izin tersimpan; banner akan muncul saat perlindungan diaktifkan."
    : "Izinkan akses situs agar banner peringatan dan sisa waktu dapat tampil.";
}

document.querySelector("#add-site-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const domain = parseDomain(newSiteInput.value);
  if (!domain) {
    siteFeedback.textContent = "Masukkan domain atau URL yang valid.";
    newSiteInput.focus();
    return;
  }
  if (sites.includes(domain)) {
    siteFeedback.textContent = "Domain tersebut sudah ada di daftar.";
    newSiteInput.focus();
    return;
  }
  sites.push(domain);
  sites.sort((left, right) => left.localeCompare(right));
  newSiteInput.value = "";
  siteFeedback.textContent = `${domain} ditambahkan ke daftar. Simpan aturan untuk menerapkan perubahan.`;
  renderSites();
  updateDirtyState();
});

document.querySelector("#grant-access").addEventListener("click", async () => {
  await requestSiteAccess();
});

enabledInput.addEventListener("change", () => {
  updateSummary();
  updateDirtyState();
});
durationInput.addEventListener("change", () => {
  updateSummary();
  updateDirtyState();
});
maxDailySessionsInput.addEventListener("change", updateDirtyState);

resetDailySessionsButton.addEventListener("click", async () => {
  const { state } = await chrome.runtime.sendMessage({ type: "RESET_DAILY_SESSIONS" });
  updateDailySessionCount(state);
});

document.querySelector("#save").addEventListener("click", async () => {
  if (sites.length === 0) {
    saveFeedback.textContent = "Tambahkan setidaknya satu domain sebelum menyimpan.";
    return;
  }
  const accessGranted = await requestSiteAccess();
  const { state } = await chrome.runtime.sendMessage({
    type: "SAVE_SETTINGS",
    enabled: enabledInput.checked,
    durationMinutes: Number(durationInput.value),
    maxDailySessions: Number(maxDailySessionsInput.value),
    sites
  });
  sites = [...state.sites];
  savedSnapshot = currentSnapshot();
  renderSites();
  updateSummary();
  updateDailySessionCount(state);
  updateDirtyState();
  saveFeedback.textContent = accessGranted
    ? "Aturan tersimpan dan timer sesi diatur ulang."
    : "Aturan tersimpan, tetapi izin banner situs belum diberikan.";
});

loadAdminSettings().catch(() => {
  saveFeedback.textContent = "Pengaturan tidak dapat dimuat. Coba muat ulang halaman.";
});