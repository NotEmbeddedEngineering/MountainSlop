# Historia zmian

Istotne zmiany w Cichej Grani zapisujemy zgodnie z [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/).

## Niewydane

### Dodano

- Aplikację desktopową z osobnym profilem zapisu i obsługą pełnego ekranu przez F11. Dostępne formaty paczek to NSIS, portable, AppImage i DMG.
- Publikację paczek Windows, Linux i macOS w GitHub Releases z tagu `vX.Y.Z` lub po ręcznym uruchomieniu workflow.
- Szarże niedźwiedzi i patrol Smoka Wawelskiego w Podziemiach Wrót. Smok ma własny model z Blendera, zionie ogniem i trafia do dziennika obserwacji.
- Pasek HP z ostrzeżeniami, odgłosy ataków, regenerację i powrót do ostatniego miejsca odpoczynku po utracie zdrowia.
- Lokalny podgląd gry uruchamiany przez `npm run dev`. Zmiany źródeł i modeli są kompilowane w pamięci.
- Automatyczne testy i sprawdzanie aktualności `index.html` na Node.js 22 w GitHub Actions.
- Publikację sprawdzonego pliku gry na GitHub Pages po udanym CI dla gałęzi `main`.

### Zmieniono

- W dzienniku, powiadomieniach i podczas wszystkich ataków niedźwiedź nosi tę samą nazwę „Kokainowy miś”.
- Niedźwiedzie mogą spokojnie obserwować gracza, raz zaszarżować albo ruszyć w pościg z serią szarż. Bieg zwiększa ryzyko pościgu. Podczas ryku niedźwiedź otwiera pysk.
- Nurt potoku zależy od szerokości koryta, spadku i odległości od brzegu. Znosi gracza i kręgi na wodzie.
- Rozszerzono reguły ignorowania lokalnych katalogów edytorów oraz plików roboczych aplikacji desktopowej.

### Naprawiono

- Usunięto widoczną granicę wody na wypływie z Modrego Stawu. Fale, piana i odbicia zmieniają się płynnie na wspólnej siatce.
- Przejmowanie kursora podczas startu i wznawiania gry z gestu użytkownika. Jeśli przeglądarka odrzuci żądanie, można rozglądać się przez przeciąganie lub strzałkami.
- Pauzę po zwolnieniu kursora oraz reakcję gry na zmianę trybu pełnoekranowego.

### Usunięto

- Archiwalny film z bieżącego drzewa projektu. Nagranie pozostaje we wcześniejszych commitach.
