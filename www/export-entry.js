import html2pdf from 'html2pdf.js';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

window.PantazisDocumentExport = {
  async createPdf(element, filename) {
    const options = {
      margin: [8, 8, 10, 8],
      filename,
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] }
    };
    const blob = await html2pdf().set(options).from(element).outputPdf('blob');
    const isAndroid = window.Capacitor?.getPlatform?.() === 'android';
    if (isAndroid) {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      const saved = await Filesystem.writeFile({
        path: `Pantazis Curtains/${filename}`,
        data: base64,
        directory: Directory.Documents,
        recursive: true
      });
      try {
        await Share.share({ title: filename, text: 'Αρχείο Pantazis Curtains', url: saved.uri, dialogTitle: 'Αποθήκευση ή κοινοποίηση PDF' });
      } catch (e) {
        // Το αρχείο έχει ήδη αποθηκευτεί στα Έγγραφα ακόμη κι αν κλείσει το παράθυρο κοινοποίησης.
      }
      return { saved: true, location: 'Documents/Pantazis Curtains' };
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return { saved: true, location: 'Λήψεις' };
  }
};
