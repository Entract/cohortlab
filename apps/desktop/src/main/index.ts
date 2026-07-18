import { join } from "node:path";
import { app, BrowserWindow, Menu, shell } from "electron";
import { CohortLabStore } from "@cohortlab/storage";
import { CatalogueStore } from "@cohortlab/catalogue";
import { DatasetService } from "./datasets/service";
import { CatalogueService } from "./catalogue/service";
import { registerCatalogueIpcHandlers, registerDatasetIpcHandlers, registerIpcHandlers, removeIpcHandlers } from "./ipc";

let mainWindow: BrowserWindow | undefined;
let store: CohortLabStore | undefined;
let catalogueStore: CatalogueStore | undefined;

function createWindow(): void {
  const window = new BrowserWindow({
    title: "CohortLab",
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: "#f3efe6",
    show: false,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    const allowedUrl = process.env.ELECTRON_RENDERER_URL;
    if (allowedUrl ? url.startsWith(allowedUrl) : url.startsWith("file://")) return;
    event.preventDefault();
  });
  window.once("ready-to-show", () => window.show());
  window.on("closed", () => {
    if (mainWindow === window) mainWindow = undefined;
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void window.loadFile(join(__dirname, "../renderer/index.html"));
  }
  mainWindow = window;
}

const acquiredLock = app.requestSingleInstanceLock();
if (!acquiredLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  void app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    const databasePath = join(app.getPath("userData"), "cohortlab.db");
    store = new CohortLabStore(databasePath);
    catalogueStore = new CatalogueStore(databasePath);
    store.ensureDefaultProject();
    registerIpcHandlers(store);
    const hierarchyDirectory = app.isPackaged
      ? join(process.resourcesPath, "metadata/nlsy79/investigator")
      : join(__dirname, "../../data/metadata/nlsy79/investigator");
    registerDatasetIpcHandlers(new DatasetService(catalogueStore, hierarchyDirectory));
    registerCatalogueIpcHandlers(new CatalogueService(catalogueStore));
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  removeIpcHandlers();
  store?.close();
  store = undefined;
  catalogueStore?.close();
  catalogueStore = undefined;
});
