# Cicha Grań

Pierwszoosobowa gra 3D o przejściu od Modrego Stawu na Wielką Turnię (2148 m n.p.m.). Dolina jest fikcyjna. Po zdobyciu szczytu można pozostać w górach, wrócić do schroniska i szukać nieodkrytych miejsc oraz zwierząt.

## Uruchomienie

Otwórz plik **Cicha Gran.html** w aktualnym Chrome lub Edge z dostępnym WebGL 2. Gotowa gra działa offline. Uruchomienie nie wymaga Node.js ani serwera. Po kliknięciu „Wyrusz na szlak” gra przejmuje wskaźnik myszy i włącza dźwięk. Jeżeli przeglądarka nie przejmie wskaźnika, przeciągnij widok myszą albo użyj strzałek. Na słabszym sprzęcie wybierz Ustawienia → Grafika → Oszczędna.

## Wędrówka

| Sterowanie | Działanie |
| --- | --- |
| W A S D | Idź do przodu, w lewo, do tyłu lub w prawo |
| Mysz lub strzałki | Rozejrzyj się |
| Shift + kierunek | Biegnij |
| Spacja + kierunek | Wspinaj się po stromym stoku |
| G | Przełączaj prowadzenie przez schronisko, obok wodospadu i prosto na szczyt |
| M | Otwórz mapę. Kliknij szlak w panelu, wybierz nazwane miejsce albo postaw własny punkt |
| N | Włącz noc lub przywróć poprzedni tryb światła |
| L | Włącz lub wyłącz latarkę |
| Kółko myszy albo − i + | Zmień powiększenie aktywnej lornetki od 2× do 12× |
| Przytrzymaj Q lub prawy przycisk myszy | Zbliż widok przez lornetkę |
| C | Zrób zdjęcie bez interfejsu |
| J lub Tab | Otwórz dziennik i album |
| E | Przy schronisku lub namiocie odpocznij do nocy albo poranka i ustaw punkt powrotu |
| H | Ukryj lub pokaż interfejs |
| F | Przełącz tryb pełnoekranowy |
| Esc lub P | Wstrzymaj grę i zwolnij mysz |

Na ekranie dotykowym lewy drążek steruje ruchem. Przeciągnij palcem po prawej stronie, żeby się rozejrzeć. Trzymaj strzałkę, żeby biec albo się wspinać. Użyj ikon lornetki, aparatu i mapy. Przyciski dotykowe przetestowano w emulacji przeglądarki.

Czerwony szlak biegnie przez schronisko, niebieski obok wodospadu. Na Hali Świstaków trasy się łączą. Dalej wypatruj tyczek i łańcuchów, przy których zużywasz mniej sił. Zatrzymaj się na chwilę, by odzyskać wytrzymałość. W głębokiej wodzie postać zacznie płynąć. Żółty szlak schodzi wzdłuż potoku do biwaku. Zielone odnogi wiodą do wieży na Bukowcu, Kamiennych Wrót i Żabiego Stawku.

Kompas domyślnie wskazuje szczyt w linii prostej. W trybie prowadzenia po szlaku pokazuje kierunek najbliższego odcinka i szacowaną długość pozostałej trasy. Możesz zejść z drogi w każdej chwili. Jeśli utkniesz, otwórz menu pauzy i wybierz powrót na polanę lub do miejsca odpoczynku.

W dzienniku czeka 11 miejsc i 5 gatunków zwierząt. Zwierzęta wpisują się do dziennika, gdy znajdą się w polu widzenia z bliska lub przez lornetkę. W ustawieniach można niezależnie zmieniać pogodę, światło, czułość myszy, ruch kamery, głośność i muzykę.

## Zapisy i zdjęcia

Postęp, ustawienia i do ośmiu zdjęć są przechowywane lokalnie przez przeglądarkę. Wróć do tego samego pliku w tym samym profilu. Przeniesienie pliku, zmiana nazwy, tryb prywatny lub wyczyszczenie danych mogą pozbawić Cię dostępu do zapisu. Zdjęcia możesz pobrać z dziennika jako pliki JPG. Nowa wyprawa zastępuje postęp po potwierdzeniu, ale zachowuje album.

## Budowanie ze źródeł

Rozpakuj archiwum i uruchom w katalogu z plikiem package.json następujące polecenia. Projekt sprawdzono przy użyciu Node.js 22 i npm 10. Pierwsze pobranie zależności może wymagać internetu.

```sh
npm ci
npm test
npm run build
```

Gotowy plik znajdziesz w `dist/Cicha Gran.html`. Otwórz go w przeglądarce. Plik `ui.html` jest szablonem kompilatora.

Testy przechodzą obie trasy do flagi, sprawdzają dojścia do czterech pobocznych celów, obie trasy z prowadzeniem kompasu, wejście do schroniska i pływanie. Symulacja korzysta z tych samych wysokości, przeszkód i fizyki co gra. Nie wymaga akceleracji graficznej.

## Struktura projektu

- `terrain.js` generuje siatkę wysokości, cieki wodne, szlaki, łańcuchy i miejsca do odkrycia. Jedna jednostka świata to metr. Północ jest skierowana wzdłuż ujemnej osi Z.
- `view.js` zawiera materiały, cienie i oświetlenie. `water.js` i `weather.js` odpowiadają za wodę, odbicia, ślady i opady.
- `nature.js` buduje roślinność i grupuje powtarzalną geometrię. `landmarks.js` oraz `backcountry.js` zawierają budowle i szczegóły doliny. `wildlife.js` odpowiada za modele i ruch zwierząt.
- `hike.js` obsługuje ruch, strome podejścia i kolizje. `guide.js` i `atlas.js` wyznaczają wskazania kompasu oraz rysują mapę.
- `sound.js` generuje muzykę i dźwięki otoczenia przez Web Audio API. `game.js` łączy sterowanie, widoki, dziennik i zapis gry.
- `ui.html` i `style.css` definiują interfejs. `build.cjs` osadza kod, kroje pisma i licencje w jednym pliku HTML.

Krajobraz, modele, animacje oraz dźwięki powstają z kodu. Gra wykorzystuje Three.js (MIT), Alegreya i Manrope (SIL Open Font License). Pełne licencje dołączono w elemencie `template#licencje` gotowego pliku HTML. Dane gry nie są wysyłane do sieci.
