# Cicha Grań na komputerze

Gra działa offline. Wersja desktopowa otwiera tę samą dolinę co [plik przeglądarkowy](../index.html). Po pobraniu gotowej paczki nie potrzebujesz Node.js ani serwera.

## Uruchomienie

| System | Przykładowa nazwa paczki | Sposób uruchomienia |
| --- | --- | --- |
| Windows | `Cicha-Gran-1.0.0-x64-portable.exe` | Uruchom plik bez instalacji. |
| Windows | `Cicha-Gran-1.0.0-x64.exe` | Uruchom instalator NSIS, potem otwórz grę z menu Start. |
| Linux | `Cicha-Gran-1.0.0-x64.AppImage` | Włącz prawo do wykonywania pliku we właściwościach i uruchom go. System musi obsługiwać AppImage. |
| macOS | `Cicha-Gran-1.0.0-arm64.dmg` | Otwórz obraz, przenieś aplikację do folderu Aplikacje i uruchom ją stamtąd. |

Nazwa paczki zawiera wersję i architekturę procesora. Wybierz plik odpowiedni dla swojego komputera. **Paczki nie mają podpisu wydawcy ani notaryzacji Apple.** Windows SmartScreen może ostrzec o nierozpoznanym wydawcy, a Gatekeeper w macOS może zablokować uruchomienie. Przed uruchomieniem sprawdź źródło pliku. Zobacz [opis podpisywania w dokumentacji Electrona](https://www.electronjs.org/docs/latest/tutorial/code-signing).

## Zapisy, zdjęcia i ustawienia

Gra przechowuje je w `localStorage` w stałym [profilu Electrona](https://www.electronjs.org/docs/latest/api/app#appgetpathname). Wersja portable również używa profilu użytkownika. Samo przeniesienie programu na inny komputer nie przeniesie postępu.

| System | Domyślny katalog profilu |
| --- | --- |
| Windows | `%APPDATA%\CichaGran` |
| Linux | `$XDG_CONFIG_HOME/CichaGran` lub `~/.config/CichaGran` |
| macOS | `~/Library/Application Support/CichaGran` |

Wersje zainstalowana, portable i deweloperska korzystają z tego samego profilu na danym koncie. **Przeglądarka ma osobny zapis.** Przed wykonaniem kopii katalogu profilu zamknij grę. Ponowne uruchomienie działającej aplikacji przywraca jej okno.

## Uruchamianie ze źródeł

Użyj Node.js 22 w wersji co najmniej 22.12.0 i npm 10. Wykonaj polecenia w głównym katalogu repozytorium.

```sh
npm ci
npm run check
npm --prefix desktop ci
npm run desktop
```

Po zmianach w źródłach gry uruchom `npm run build` przed `npm run check`. Polecenia desktopowe korzystają z gotowego pliku `index.html`. Serwer z `npm run dev` przebudowuje grę tylko w pamięci, więc zmiany w podglądzie pojawią się w aplikacji po zapisaniu nowego pliku i ponownym uruchomieniu.

### Tworzenie paczek

```sh
npm run desktop:dist
```

Uruchom polecenie na docelowym systemie. [electron-builder](https://www.electron.build/) zapisze paczki w `desktop/dist/`. Na Windows powstaną oba warianty. Pierwsza instalacja zależności, uruchomienie i pakowanie mogą wymagać pobrania narzędzi z sieci. Budowanie lokalne pozostawia paczki na dysku bez publikacji.

## Wydania na GitHubie

[Workflow Release](../.github/workflows/release.yml) uruchamia się po wysłaniu tagu w formacie `vX.Y.Z`, na przykład `v1.0.0`. Można go też uruchomić ręcznie w **Actions → Release → Run workflow**, podając w polu `tag` istniejący tag w tym formacie. Oba warianty publikują [GitHub Release](https://github.com/NotEmbeddedEngineering/MountainSlop/releases). Do lokalnego testu bez publikacji służy `npm run desktop:dist`.

1. Workflow ustala commit wskazany przez tag i uruchamia dla niego `npm ci` oraz `npm run check`.
2. Windows, Ubuntu i macOS pakują ten sam commit. Numer wersji paczki pochodzi z tagu bez początkowego „v”. Zmiana wersji zachodzi wyłącznie w kopii roboczej na maszynie budującej.
3. Po zbudowaniu wszystkich paczek osobne zadanie sprawdza ponownie położenie tagu i obecność kompletu czterech plików. Tylko to zadanie może utworzyć wydanie. Jeśli tag się zmienił, brakuje paczki lub wydanie już istnieje, workflow zakończy się błędem.

Wysyłanie zmian na `main` bez tagu pozostaje ścieżką publikacji przeglądarkowej przez Pages.

## Dlaczego Electron

Gra korzysta z WebGL 2, przejmowania kursora i pełnego ekranu. Sprawdzamy ją w przeglądarkach opartych na Chromium. Electron dołącza własny Chromium do wydania na każdy system. Dzięki temu możemy sprawdzać tę samą wersję silnika na trzech platformach. Tauri korzysta z [systemowych komponentów WebView](https://v2.tauri.app/reference/webview-versions/), w tym WebKit na macOS, co wymagałoby dodatkowych testów zgodności. Kosztem wyboru Electrona jest większa paczka.

Osobny [pakiet desktopowy](../desktop/package.json) zawiera zależności Electrona i konfigurację pakowania. Pole `overrides` ustala poprawione wersje `tar` i `minimatch` dla narzędzi budujących paczki. Po aktualizacji electron-buildera sprawdź, czy te wpisy są nadal potrzebne. [Proces główny](../desktop/main.cjs) otwiera przez `loadFile` plik z katalogu projektu albo jego kopię w zasobach aplikacji. Okno działa z włączoną izolacją kontekstu i piaskownicą oraz wyłączonym dostępem strony do Node.js. Nie ma skryptu preload. Proces blokuje nawigację, dodatkowe okna i żądania zewnętrzne. Gra może ładować własny dokument oraz dane wbudowane w plik.

## Sprawdzenie gotowej paczki

Powtórz próbę osobno dla obu wariantów Windows, AppImage i aplikacji z DMG. Zapisz wersję systemu, architekturę i wynik każdego kroku. Jeśli system blokuje uruchomienie, odnotuj to przed oceną sterowania.

1. Uruchom grę bez połączenia z internetem. Poczekaj na widok doliny i menu. Użyj F11 dwa razy. Powinien włączać i wyłączać pełny ekran. Na klawiaturach z funkcjami multimedialnymi może być potrzebne Fn.
2. Kliknij „Wyrusz na szlak” albo „Kontynuuj wędrówkę”. Obróć kamerę kilka razy w tę samą stronę. Po przejęciu myszy wskaźnik znika, a krawędź ekranu nie ogranicza obrotu. Jeśli przejęcie się nie uda, sprawdź komunikat, przeciąganie i strzałki.
3. W czasie gry włącz pełny ekran klawiszem F i wyjdź przez F11. Następnie wykonaj próbę w odwrotnej kolejności. Obraz powinien wypełniać okno, a mysz nadal obracać kamerę. W macOS poczekaj na koniec animacji przejścia.
4. Trzymając W, naciśnij Esc. Zwolnij W. W pauzie wskaźnik powinien być widoczny. Kliknij „Wróć na szlak” i sprawdź, czy kamera reaguje, a postać stoi.
5. Otwórz drugą kopię programu. Powinno wrócić pierwsze okno z tą samą wędrówką.
6. Zmień ustawienie, wykonaj zdjęcie i wybierz „Zapisz i wyjdź do menu”. Zamknij aplikację całkowicie. W macOS użyj Cmd+Q. Uruchom ponownie z innego katalogu lub innego wariantu paczki. Sprawdź wznowienie, pozycję, ustawienia i album.
