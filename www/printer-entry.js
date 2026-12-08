import { Printer } from '@bcyesil/capacitor-plugin-printer';
import { App } from '@capacitor/app';
window.PantazisPrinter = Printer;

// Android hardware/system back must navigate inside the app, never close the WebView.
if (window.Capacitor?.getPlatform?.() === 'android') {
  App.addListener('backButton', () => {
    if (typeof window.pantazisGoBack === 'function') window.pantazisGoBack();
  }).catch(error => console.warn('Android back listener:', error));
}
