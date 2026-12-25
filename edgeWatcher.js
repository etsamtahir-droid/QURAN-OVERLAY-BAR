const { screen } = require("electron");
const { execFile } = require("child_process");

let hideTimer = null;
let panelOpen = false;
let timerStarted = false;

function setPanelOpen(isOpen) {
  panelOpen = Boolean(isOpen);
  if (panelOpen && hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
}

function isPowerPointFullscreen(cb) {
  const ps = `
    Add-Type @"
    using System;
    using System.Runtime.InteropServices;
    public struct RECT { public int Left, Top, Right, Bottom; }
    public class Win32 {
      [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
      [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
      [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
    }
"@;
    $h = [Win32]::GetForegroundWindow();
    $pid = 0; [Win32]::GetWindowThreadProcessId($h, [ref]$pid) | Out-Null;
    $p = Get-Process -Id $pid -ErrorAction SilentlyContinue;
    $r = New-Object RECT; [Win32]::GetWindowRect($h, [ref]$r) | Out-Null;
    $w = $r.Right - $r.Left; $ht = $r.Bottom - $r.Top;
    if ($p -and $p.ProcessName -eq "POWERPNT" -and $w -ge 1280 -and $ht -ge 720) { "1" } else { "0" }
  `;
  execFile("powershell", ["-NoProfile", "-Command", ps], (err, out) => {
    cb(!err && out.trim() === "1");
  });
}

function startEdgeWatcher(barWin) {
  if (timerStarted) return;
  timerStarted = true;

  setInterval(() => {
    if (!barWin || barWin.isDestroyed()) return;
    const pt = screen.getCursorScreenPoint();
    const disp = screen.getDisplayNearestPoint(pt);
    const bottomEdge = disp.bounds.y + disp.bounds.height;
    const nearBottom = pt.y >= bottomEdge - 8;
    const b = barWin.getBounds();
    const insideBar =
      barWin.isVisible() &&
      pt.x >= b.x - 12 &&
      pt.x <= b.x + b.width + 12 &&
      pt.y >= b.y - 12 &&
      pt.y <= b.y + b.height + 12;

    isPowerPointFullscreen((isPptFs) => {
      if (barWin.isDestroyed()) return;
      if (!isPptFs && !panelOpen) {
        barWin.hide();
        return;
      }
      if (nearBottom || insideBar || panelOpen) {
        if (hideTimer) {
          clearTimeout(hideTimer);
          hideTimer = null;
        }
        if (!barWin.isVisible()) {
          barWin.setAlwaysOnTop(true, "screen-saver");
          barWin.showInactive();
        }
      } else if (!hideTimer) {
        hideTimer = setTimeout(() => {
          hideTimer = null;
          if (!panelOpen && barWin && !barWin.isDestroyed()) barWin.hide();
        }, 1800);
      }
    });
  }, 220);
}

module.exports = { startEdgeWatcher, setPanelOpen };
