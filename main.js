const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

// Αποφυγή λευκής οθόνης σε ορισμένες κάρτες γραφικών
app.disableHardwareAcceleration();

function createWindow() {
  const win = new BrowserWindow({
    width: 1100, height: 800,
    backgroundColor: '#f4f1ec',
    title: 'Pantazis Curtains',
    icon: path.join(__dirname, 'resources', 'icon.png'),
    webPreferences: { contextIsolation: true }
  });
  Menu.setApplicationMenu(null);
  const file = path.join(__dirname, 'www', 'index.html');
  win.webContents.on('did-fail-load', (e, code, desc) => {
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
      '<h2>Σφάλμα φόρτωσης</h2><p>' + desc + '</p><p>' + file + '</p>'));
  });
  // F12 ανοίγει τα εργαλεία ελέγχου, αν χρειαστεί διάγνωση
  win.webContents.on('before-input-event', (e, input) => {
    if (input.key === 'F12' && input.type === 'keyDown') win.webContents.toggleDevTools();
  });
  win.loadFile(file);
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
