const acknowledgeButton = document.querySelector("#acknowledge");
const message = document.querySelector("#message");

chrome.runtime.sendMessage({ type: "GET_STATE" }).then(({ state }) => {
  if (state.expiredReason !== "daily-limit") return;
  document.querySelector("#eyebrow").textContent = "BATAS HARIAN TERCAPAI";
  document.querySelector("#title").textContent = "Jatah sesi hari ini sudah habis.";
  document.querySelector("#copy").textContent = `Batas ${state.maxDailySessions} sesi per hari sudah tercapai. Situs game diblokir sampai besok atau sampai hitungan direset dari halaman admin.`;
}).catch(() => {});

acknowledgeButton.addEventListener("click", async () => {
  acknowledgeButton.disabled = true;
  try {
    await chrome.runtime.sendMessage({ type: "ACK_EXPIRED" });
  } catch {
    message.textContent = "Tidak dapat membuka beranda. Coba muat ulang halaman ini.";
    acknowledgeButton.disabled = false;
  }
});