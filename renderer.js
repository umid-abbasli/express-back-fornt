// login.html və ya başqa render JS faylında
window.electronAPI.onUpdateStatus((data) => {
  if (data.type === "available") {
    toastr.info(data.message, "Yeniləmə");
  } else if (data.type === "downloaded") {
    toastr.success(data.message, "Yeniləmə Hazır");
    // Klik edəndə yeniləməni quraşdırmaq üçün:
    document.querySelector("#update-btn")?.addEventListener("click", () => {
      window.electronAPI.installUpdate();
    });
  }
});
if (!window.electronAPI?.getAppInfo) {
  console.warn("preload yoxdur");
  // burda səhifəni uçurtma
}


window.electronAPI.onUpdateProgress((data) => {
  toastr.clear();
  toastr.info(`Yüklənir: ${data.percent}% (${data.transferred}MB / ${data.total}MB)`, "Yeniləmə");
});
