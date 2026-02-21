const { app, BrowserWindow } = require("electron");
const { spawn } = require("child_process");
const path = require("path");

let mainWindow;
let serverProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750
  });

  mainWindow.loadURL("http://localhost:3000");
}

app.whenReady().then(() => {
  serverProcess = spawn("node", ["server.js"], {
    cwd: __dirname,
    shell: true
  });

  setTimeout(() => {
    createWindow();
  }, 2000);
});

app.on("window-all-closed", () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== "darwin") app.quit();
});