// preload.js
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  startUpdateCheck: () => ipcRenderer.invoke("start-update-check"),
  onUpdateStatus: (cb) => ipcRenderer.on("update-status", (_e, d) => cb(d)),
  onUpdateProgress: (cb) => ipcRenderer.on("update-progress", (_e, d) => cb(d)),
  installUpdate: () => ipcRenderer.invoke("install-update"),
  getAppInfo: () => ipcRenderer.invoke("get-app-info"),
});
