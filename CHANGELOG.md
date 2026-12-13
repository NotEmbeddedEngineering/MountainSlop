# Historia zmian

Istotne zmiany w Cichej Grani zapisujemy zgodnie z [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/).

## Niewydane

### Dodano

- Lokalny podgląd gry uruchamiany przez `npm run dev`. Zmiany źródeł i modeli są kompilowane w pamięci.
- Automatyczne testy i sprawdzanie aktualności `index.html` na Node.js 22 w GitHub Actions.
- Publikację sprawdzonego pliku gry na GitHub Pages po udanym CI dla gałęzi `main`.

### Zmieniono

- Rozszerzono reguły ignorowania lokalnych katalogów edytorów oraz plików roboczych aplikacji desktopowej.

### Naprawiono

- Przejmowanie kursora podczas startu i wznawiania gry z gestu użytkownika. Jeśli przeglądarka odrzuci żądanie, można rozglądać się przez przeciąganie lub strzałkami.
- Pauzę po zwolnieniu kursora oraz reakcję gry na zmianę trybu pełnoekranowego.

### Usunięto

- Archiwalny film z bieżącego drzewa projektu. Nagranie pozostaje we wcześniejszych commitach.
