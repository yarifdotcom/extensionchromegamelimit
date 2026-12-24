const acknowledgeButton = document.querySelector("#acknowledge");
const message = document.querySelector("#message");

acknowledgeButton.addEventListener("click", async () => {
  acknowledgeButton.disabled = true;
  try {
    await chrome.runtime.sendMessage({ type: "ACK_EXPIRED" });
  } catch {
    message.textContent = "Tidak dapat membuka beranda. Coba muat ulang halaman ini.";
    acknowledgeButton.disabled = false;
  }
});