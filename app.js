// main.js
const { app, BrowserWindow, ipcMain } = require("electron");
const { autoUpdater } = require("electron-updater");
const path = require("path");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadFile("./pages/login.html");
}

function sendToRenderer(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

// Yalnız indexdən siqnal gələndə yoxla
ipcMain.handle("start-update-check", async () => {
  if (!app.isPackaged) {
    // DEV: toastr test üçün fake eventlər
    setTimeout(() => {
      sendToRenderer("update-status", { type: "available", msg: "DEV: Yeni versiya mövcuddur" });
    }, 500);
    setTimeout(() => {
      sendToRenderer("update-progress", { percent: 42.5, transferredMB: "12.3", totalMB: "30.0" });
    }, 1500);
    setTimeout(() => {
      sendToRenderer("update-status", { type: "downloaded", msg: "DEV: Yükləmə hazırdır" });
    }, 3000);
    return;
  }

  // REAL: packaged app üçün
  autoUpdater.autoDownload = true; // progress eventləri üçün
  autoUpdater.checkForUpdates();   // ❗ notify versiyasını işlətmə
});

// autoUpdater eventləri -> renderer
autoUpdater.on("checking-for-update", () => {
  console.log("🔍 Yenilənmələr yoxlanılır...");
});

autoUpdater.on("update-available", (info) => {
  console.log("✅ Yeni versiya tapıldı:", info.version);
  sendToRenderer("update-status", { type: "available", msg: "Yeni versiya mövcuddur, endirilir..." });
});

autoUpdater.on("update-not-available", (info) => {
  console.log("ℹ️ Yenilənmə yoxdur. Cari versiya:", info.version);
});

autoUpdater.on("download-progress", (p) => {
  console.log(`📥 Yükləmə: ${p.percent.toFixed(1)}%`);
  sendToRenderer("update-progress", {
    percent: Number(p.percent.toFixed(1)),
    transferredMB: (p.transferred / 1024 / 1024).toFixed(2),
    totalMB: (p.total / 1024 / 1024).toFixed(2),
  });
});

autoUpdater.on("update-downloaded", (info) => {
  console.log("🎉 Yenilənmə yükləndi:", info.version);
  sendToRenderer("update-status", { type: "downloaded", msg: "Yükləmə hazırdır" });
});

autoUpdater.on("error", (error) => {
  console.error("❌ Yenilənmə xətası:", error);
});

// Toastr-dan “Quraşdır” kliklənəndə
ipcMain.handle("install-update", () => autoUpdater.quitAndInstall());

// App lifecycle
app.whenReady().then(() => {
  createWindow();
  
  // Автоматическая проверка обновлений при запуске
  if (app.isPackaged) {
    autoUpdater.autoDownload = true;
    autoUpdater.checkForUpdates();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
