# Nivaro-Website

Quellcode von https://nivaromc.de – reines HTML, CSS und JavaScript, kein Build nötig.

## Hochladen

`index.html`, `impressum.html`, `datenschutz.html`, `style.css`, `app.js` sowie die Ordner `img/` und `fonts/` auf den Webspace kopieren.

**Nicht löschen:** `api.php` (samt zugehöriger Daten) und der Ordner `bilder/` liegen nur auf dem Webspace und nicht in diesem Repo.

Nach Änderungen an `style.css` oder `app.js` die Zahl hinter `?v=` in den HTML-Dateien erhöhen, damit Browser die neue Version laden.

## Selbst gezeichnet

- `tools/build_font.py` baut die Blockschrift `fonts/nivaro-block.woff2`
- `tools/build_button.py` baut den Goldknopf und die Schneekante

Textschrift: VT323 (SIL Open Font License, siehe `fonts/OFL-VT323.txt`).
