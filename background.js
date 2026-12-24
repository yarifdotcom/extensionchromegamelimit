const DEFAULT_STATE = {
  enabled: true,
  durationMinutes: 15,
  maxDailySessions: 5,
  sites: ["crazygames.com", "playgama.com"],
  elapsedMs: 0,
  activeSince: null,
  activeTabId: null,
  sessionWindowId: null,
  dailySessionDate: null,
  dailySessionCount: 0,
  dailySessionStarted: false,
  expired: false,
  expiredReason: null,
  expiredTabId: null
};

let syncQueue = Promise.resolve();

async function getState() {
  const stored = await chrome.storage.local.get("guardianState");
  const state = { ...DEFAULT_STATE, ...(stored.guardianState || {}) };
  const today = getLocalDateKey();
  const dateChanged = state.dailySessionDate !== today;
  if (dateChanged) {
    state.dailySessionDate = today;
    state.dailySessionCount = 0;
    if (state.expiredReason === "daily-limit") {
      state.expired = false;
      state.expiredReason = null;
      state.expiredTabId = null;
      state.dailySessionStarted = false;
    }
  }
  if (stored.guardianState?.dailySessionStarted === undefined) {
    state.dailySessionStarted = state.elapsedMs > 0;
  }
  if (state.dailySessionCount < 0 || !Number.isFinite(state.dailySessionCount)) state.dailySessionCount = 0;
  if (state.dailySessionDate !== stored.guardianState?.dailySessionDate
      || state.dailySessionStarted !== stored.guardianState?.dailySessionStarted
      || state.dailySessionCount !== stored.guardianState?.dailySessionCount) {
    await saveState(state);
  }
  return state;
}

function getLocalDateKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

async function saveState(state) {
  await chrome.storage.local.set({ guardianState: state });
}

async function recoverUnreachableExpiredSession(state) {
  if (!state.expired || state.expiredTabId !== null) return;
  state.expired = false;
  state.expiredReason = null;
  state.elapsedMs = 0;
  state.activeSince = null;
  state.activeTabId = null;
  await saveState(state);
}

function enqueueSync() {
  syncQueue = syncQueue.then(syncTracking).catch((error) => {
    console.error("Game Time Guardian sync failed", error);
  });
  return syncQueue;
}

function matchesSite(url, sites) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return sites.some((site) => hostname === site || hostname.endsWith(`.${site}`));
  } catch {
    return false;
  }
}

function originPatternForUrl(url, sites) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    const site = sites.find((candidate) => hostname === candidate || hostname.endsWith(`.${candidate}`));
    return site ? `*://*.${site}/*` : null;
  } catch {
    return null;
  }
}

async function injectOverlay(tabId, url, state = null) {
  const currentState = state || await getState();
  if (!currentState.enabled || !url || !matchesSite(url, currentState.sites)) return;
  const origin = originPatternForUrl(url, currentState.sites);
  if (!origin || !await chrome.permissions.contains({ origins: [origin] })) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["site-overlay.js"]
    });
  } catch {
    // Restricted browser pages cannot run extension scripts.
  }
}

async function refreshOpenOverlays() {
  const state = await getState();
  if (!state.enabled) return;
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs
    .filter((tab) => tab.id !== undefined && tab.url && matchesSite(tab.url, state.sites))
    .map((tab) => injectOverlay(tab.id, tab.url, state)));
}

async function getFocusedActiveTab() {
  const focusedWindow = await chrome.windows.getLastFocused({ windowTypes: ["normal"] });
  if (!focusedWindow.focused) return null;
  const [tab] = await chrome.tabs.query({ active: true, windowId: focusedWindow.id });
  return tab || null;
}

async function expireSession(state, tabId, reason = "duration") {
  state.expired = true;
  state.expiredReason = reason;
  state.expiredTabId = tabId;
  state.activeSince = null;
  state.activeTabId = null;
  await saveState(state);
  await chrome.alarms.clear("session-expiry");
  if (tabId !== null) {
    const expiredUrl = chrome.runtime.getURL("expired.html");
    try {
      await chrome.tabs.update(tabId, { url: expiredUrl });
    } catch {
      state.expiredTabId = null;
      await saveState(state);
    }
  }
}

async function syncTracking() {
  const state = await getState();
  const now = Date.now();

  if (state.activeSince !== null) {
    state.elapsedMs += Math.max(0, now - state.activeSince);
    state.activeSince = null;
  }

  if (!state.enabled || state.expired) {
    if (state.expired && state.enabled) {
      const activeTab = await getFocusedActiveTab();
      if (activeTab?.url && matchesSite(activeTab.url, state.sites)) {
        state.expiredTabId = activeTab.id;
        await saveState(state);
        try {
          await chrome.tabs.update(activeTab.id, { url: chrome.runtime.getURL("expired.html") });
        } catch {
          state.expiredTabId = null;
          await saveState(state);
        }
      } else {
        state.activeTabId = null;
        await saveState(state);
      }
    }
    state.activeTabId = null;
    await saveState(state);
    await chrome.alarms.clear("session-expiry");
    await chrome.alarms.clear("session-checkpoint");
    return;
  }

  const activeTab = await getFocusedActiveTab();
  const isGameTab = activeTab?.url && matchesSite(activeTab.url, state.sites);
  const durationMs = Math.max(1, Number(state.durationMinutes)) * 60_000;

  if (state.elapsedMs >= durationMs) {
    await expireSession(state, state.activeTabId ?? (isGameTab ? activeTab.id : null));
    return;
  }

  if (isGameTab) {
    if (!state.dailySessionStarted) {
      const maxDailySessions = Math.max(1, Number(state.maxDailySessions) || 5);
      if (state.dailySessionCount >= maxDailySessions) {
        await expireSession(state, activeTab.id, "daily-limit");
        return;
      }
      state.dailySessionCount += 1;
      state.dailySessionStarted = true;
    }
    state.activeSince = now;
    state.activeTabId = activeTab.id;
    state.sessionWindowId = activeTab.windowId;
  } else {
    state.activeTabId = null;
  }

  await saveState(state);
  await chrome.alarms.clear("session-expiry");
  await chrome.alarms.clear("session-checkpoint");
  if (state.activeSince !== null) {
    await chrome.alarms.create("session-expiry", {
      when: now + Math.max(1, durationMs - state.elapsedMs)
    });
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.local.get("guardianState");
  if (!stored.guardianState) await saveState(DEFAULT_STATE);
  else await recoverUnreachableExpiredSession({ ...DEFAULT_STATE, ...stored.guardianState });
  await chrome.alarms.clear("session-checkpoint");
  enqueueSync();
  refreshOpenOverlays();
});

chrome.runtime.onStartup.addListener(async () => {
  const state = await getState();
  state.elapsedMs = 0;
  state.activeSince = null;
  state.activeTabId = null;
  state.sessionWindowId = null;
  state.dailySessionStarted = false;
  state.expired = false;
  state.expiredReason = null;
  state.expiredTabId = null;
  await saveState(state);
  await chrome.alarms.clear("session-expiry");
  await chrome.alarms.clear("session-checkpoint");
  enqueueSync();
  refreshOpenOverlays();
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  enqueueSync();
  chrome.tabs.get(tabId).then((tab) => injectOverlay(tabId, tab.url)).catch(() => {});
});
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url || changeInfo.status === "complete") enqueueSync();
  if (changeInfo.status === "complete" && tab.url) injectOverlay(tabId, tab.url);
});
chrome.tabs.onRemoved.addListener(enqueueSync);
chrome.windows.onFocusChanged.addListener(enqueueSync);
chrome.windows.onRemoved.addListener((windowId) => {
  syncQueue = syncQueue.then(async () => {
    const state = await getState();
    if (state.sessionWindowId !== windowId) return;
    state.elapsedMs = 0;
    state.activeSince = null;
    state.activeTabId = null;
    state.sessionWindowId = null;
    state.dailySessionStarted = false;
    state.expired = false;
    state.expiredReason = null;
    state.expiredTabId = null;
    await saveState(state);
    await chrome.alarms.clear("session-expiry");
  }).catch((error) => {
    console.error("Game Time Guardian window reset failed", error);
  });
});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "session-expiry") enqueueSync();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_STATE") {
    getState().then((state) => sendResponse({ state }));
    return true;
  }

  if (message.type === "SAVE_SETTINGS") {
    (async () => {
      const current = await getState();
      const sites = [...new Set(message.sites.map((site) => site.toLowerCase()))];
      const state = {
        ...current,
        enabled: Boolean(message.enabled),
        durationMinutes: Number(message.durationMinutes),
        maxDailySessions: Math.max(1, Number(message.maxDailySessions) || 5),
        sites,
        elapsedMs: 0,
        activeSince: null,
        activeTabId: null,
        sessionWindowId: null,
        dailySessionStarted: false,
        expired: false,
        expiredReason: null
      };
      if (!state.enabled && current.expiredTabId !== null) {
        try {
          await chrome.tabs.update(current.expiredTabId, { url: chrome.runtime.getURL("hub.html") });
        } catch {
          // The timed-out tab may already have been closed.
        }
        state.expiredTabId = null;
        state.expiredReason = null;
      }
      await saveState(state);
      await enqueueSync();
      await refreshOpenOverlays();
      sendResponse({ state });
    })();
    return true;
  }

  if (message.type === "SET_ENABLED") {
    (async () => {
      const state = await getState();
      state.enabled = Boolean(message.enabled);
      if (!state.enabled && state.expiredTabId !== null) {
        try {
          await chrome.tabs.update(state.expiredTabId, { url: chrome.runtime.getURL("hub.html") });
        } catch {
          // The timed-out tab may already have been closed.
        }
        state.expiredTabId = null;
        state.expired = false;
        state.expiredReason = null;
      }
      await saveState(state);
      await enqueueSync();
      await refreshOpenOverlays();
      sendResponse({ state: await getState() });
    })();
    return true;
  }

  if (message.type === "ACK_EXPIRED") {
    (async () => {
      const state = await getState();
      state.expired = false;
      state.expiredTabId = null;
      state.elapsedMs = 0;
      state.activeSince = null;
      state.activeTabId = null;
      state.sessionWindowId = null;
      state.dailySessionStarted = false;
      state.expiredReason = null;
      await saveState(state);
      if (sender.tab?.id !== undefined) {
        await chrome.tabs.update(sender.tab.id, { url: chrome.runtime.getURL("hub.html") });
      }
      await enqueueSync();
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === "RESET_DAILY_SESSIONS") {
    (async () => {
      const state = await getState();
      const expiredTabId = state.expiredReason === "daily-limit" ? state.expiredTabId : null;
      state.dailySessionDate = getLocalDateKey();
      state.dailySessionCount = 0;
      if (expiredTabId !== null) {
        state.expired = false;
        state.expiredReason = null;
        state.expiredTabId = null;
        state.elapsedMs = 0;
        state.activeSince = null;
        state.activeTabId = null;
        state.sessionWindowId = null;
        state.dailySessionStarted = false;
      }
      await saveState(state);
      if (expiredTabId !== null) {
        try {
          await chrome.tabs.update(expiredTabId, { url: chrome.runtime.getURL("hub.html") });
        } catch {
          // The warning tab may already have been closed.
        }
        await enqueueSync();
      }
      sendResponse({ state });
    })();
    return true;
  }

  if (message.type === "REFRESH_OVERLAYS") {
    refreshOpenOverlays().then(() => sendResponse({ ok: true }));
    return true;
  }
});