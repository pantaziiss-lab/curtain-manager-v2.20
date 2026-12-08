PANTAZIS CURTAINS 2.1.9 — ΝΕΟ REPOSITORY

1. Δημιουργήστε νέο repository: pantazis-curtains-2.1.9
2. Αποσυμπιέστε το ZIP και ανεβάστε ΟΛΑ τα περιεχόμενα στη ρίζα του repository.
3. Βεβαιωθείτε ότι package.json, main.js και www/index.html είναι στη σωστή θέση.
4. Το workflow βρίσκεται στο .github/workflows/main.yml.
5. Κάντε Commit changes και ανοίξτε Actions. Το build τρέχει σε push στο main ή με Run workflow.

Η έκδοση 2.1.9 διορθώνει τη διαγραφή επιμετρήσεων με tombstones στο Firebase.
Δεν χρειάζεται νέο Firebase project ή αλλαγή των ρυθμίσεων URL/κωδικού.
Για σωστό συγχρονισμό, εγκαταστήστε τη νέα έκδοση σε κάθε συσκευή που χρησιμοποιεί την ίδια βάση.

Artifacts: pantazis-curtains-windows-exe και pantazis-curtains-android-apk.
Τοπικοί έλεγχοι JavaScript εκτελούνται από το workflow. Το πραγματικό build πρέπει να επιβεβαιωθεί από το GitHub Actions.
