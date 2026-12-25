const { app, BrowserWindow, screen, ipcMain , session } = require("electron");
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu-compositing");
app.commandLine.appendSwitch("disable-direct-composition");
const http = require("http");
const path = require("path");
require("./bridge-server");

let win;
let hideCooldownUntil = 0;
const BAR_W = 1760;
const BAR_H = 64;
const EDGE_TRIGGER_PX = 4;

function postToRoom(payload) {
  try {
    const body = JSON.stringify(payload || {});
    const req = http.request({
      hostname: "127.0.0.1",
      port: 4789,
      path: "/ujala-action",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body)
      }
    });
    req.on("error", (err) => console.log("BRIDGE_ERR:", err.message));
    req.write(body);
    req.end();
  } catch (err) {
    console.log("BRIDGE_EX:", err.message);
  }
}

function createBar() {
  const display = screen.getPrimaryDisplay();
  const { x, y, width, height } = display.bounds;

  win = new BrowserWindow({
    width: BAR_W,
    height: BAR_H,
    x: x + Math.round((width - BAR_W) / 2),
    y: y + height - BAR_H - 12,
    frame: false,
    transparent: false, backgroundColor: "#0f172a", alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    focusable: false,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  win.setAlwaysOnTop(true, "screen-saver");
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, "bar.html"));
  win.hide();

  setInterval(() => {
    if (!win || win.isDestroyed()) return;
    if (Date.now() < hideCooldownUntil) return;

    const pt = screen.getCursorScreenPoint();
    const bounds = win.getBounds();

    const atVeryBottomEdge = pt.y >= y + height - EDGE_TRIGGER_PX;
    const insideBar =
      win.isVisible() &&
      pt.x >= bounds.x - 8 &&
      pt.x <= bounds.x + bounds.width + 8 &&
      pt.y >= bounds.y - 8 &&
      pt.y <= bounds.y + bounds.height + 8;

    if (atVeryBottomEdge || insideBar) {
      if (!win.isVisible()) win.showInactive();
    } else if (win.isVisible()) {
      win.hide();
    }
  }, 150);
}

ipcMain.on("action", (_event, payload) => {
  if (!payload || typeof payload.cmd !== "string") return;
  console.log("BAR_ACTION:", JSON.stringify(payload));
  if (payload.cmd === "hide-bar" && win && !win.isDestroyed()) {
    hideCooldownUntil = Date.now() + 5000;
    win.hide();
    return;
  }
  postToRoom(payload);
});

app.whenReady().then(createBar);









let __lastBridgeId = null;
setInterval(() => { const req = http.get({ hostname: '127.0.0.1', port: 4789, path: '/ujala-action/latest', timeout: 1000 }, (res) => { let d = ''; res.on('data', (c) => d += c); res.on('end', () => { try { const a = JSON.parse(d).action; if (!a || !a.id || a.id === __lastBridgeId) return; __lastBridgeId = a.id; const p = a.payload || {}; if (!['chat','participants','settings'].includes(p.cmd)) return; if (p.active === false) { if (panelWin && !panelWin.isDestroyed() && activePanel === p.cmd) { panelWin.hide(); activePanel = null; } return; } activePanel = null; toggleOverlayPanel(p.cmd); if (panelWin && !panelWin.isDestroyed()) { panelWin.setAlwaysOnTop(true, 'screen-saver'); panelWin.show(); panelWin.moveTop(); panelWin.focus(); } } catch (_) {} }); }); req.on('error', () => {}); }, 250);
