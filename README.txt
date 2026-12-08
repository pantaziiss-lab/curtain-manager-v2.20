PANTAZIS CURTAINS 2.0 — NEW GITHUB REPOSITORY

Αυτό το ZIP είναι έτοιμο για ανέβασμα σε ΚΑΙΝΟΥΡΙΟ GitHub repository.
Ανέβασε τα ΠΕΡΙΕΧΟΜΕΝΑ του ZIP στη ρίζα του repository (όχι τον εξωτερικό φάκελο).

Αρχεία που πρέπει να φαίνονται στη ρίζα:
- package.json
- main.js
- capacitor.config.json
- φάκελος www/
- φάκελος resources/
- φάκελος scripts/
- φάκελος .github/workflows/ με το build.yml

ΔΗΜΙΟΥΡΓΙΑ REPOSITORY
1. Στο GitHub πάτησε New repository.
2. Όρισε όνομα π.χ. pantazis-curtains.
3. Δημιούργησέ το χωρίς να προσθέσεις README, .gitignore ή license από το GitHub.
4. Κάνε upload τα περιεχόμενα αυτού του ZIP στη ρίζα του repository.
5. Βεβαιώσου ότι το workflow βρίσκεται ακριβώς εδώ: .github/workflows/build.yml
6. Κάνε Commit changes.
7. Άνοιξε Actions και επίλεξε Build Pantazis Curtains 2.1 (Windows + Android).
8. Πάτησε Run workflow. Μετά την ολοκλήρωση, κατέβασε τα artifacts:
   - pantazis-curtains-2.0-windows
   - pantazis-curtains-2.0-android-apk

ΣΗΜΑΝΤΙΚΟ
- Το workflow εκτελείται σε push στο branch main ή χειροκίνητα από Actions.
- Αν δημιουργήσεις άλλο βασικό branch, άλλαξε το branches: [main] στο workflow.
- Πριν χρησιμοποιήσεις την εφαρμογή, κράτησε αντίγραφο ασφαλείας των παλιών δεδομένων από τις Ρυθμίσεις.
- Για συγχρονισμό μεταξύ συσκευών, χρησιμοποίησε τις ίδιες ρυθμίσεις Firebase URL και κωδικό καταστήματος.
- Οι οικονομικές εγγραφές είναι για εσωτερική παρακολούθηση. Η εφαρμογή δεν εκδίδει φορολογικά παραστατικά.
- Τα SMS ανοίγουν την εφαρμογή μηνυμάτων για επιβεβαίωση και αποστολή από τον χρήστη.

ΤΟΠΙΚΟΣ ΕΛΕΓΧΟΣ
npm install
npm run check
npm run build:printer

Windows build:
npm run build:exe

Android build:
npx cap add android
npx cap sync android
# Έπειτα εφαρμόζονται τα εικονίδια και εκτελείται το Gradle build όπως στο workflow.


Έκδοση 2.1: Το κεντρικό μενού μεταφέρθηκε σε αναδιπλούμενο πλαϊνό μενού με κουμπί τριών γραμμών (☰), για ευκολότερη χρήση σε κινητά και υπολογιστές.
