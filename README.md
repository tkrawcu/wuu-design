# WUU.DESIGN

Strona internetowa: **https://tkrawcu.github.io/wuu-design/**

## Jak edytować

| Plik | Podstrona |
| --- | --- |
| `index.html` | Strona główna |
| `pod-klucz.html` | Realizacje pod klucz |
| `wnetrza.html` | Projektowanie wnętrz |
| `meble.html` | Meble na wymiar |
| `realizacje.html` | Realizacje |
| `proces.html` | Proces |
| `kontakt.html` | Kontakt |
| `polityka-prywatnosci.html` | Polityka prywatności (do uzupełnienia: `[pełna nazwa firmy]`) |

* **Teksty**: otwórz plik, znajdź tekst (Ctrl+F), popraw i zapisz.
* **Zdjęcia i filmy**: są w folderze `assets/`. Żeby podmienić zdjęcie, wgraj nowy plik
  pod tą samą nazwą albo zmień nazwę w pliku `.html`.
* **Nagłówek, stopka i formularz** powtarzają się na podstronach, więc zmianę trzeba
  wprowadzić w każdym pliku.
* `dane-strony.js` to dane do uzupełnienia, `wyslij.php` to obsługa formularzy.
* `site.js` to zachowanie strony (slajdy, zakładki, filtry, formularze), `site.css`
  to poprawki dla telefonów. Główne style są na początku każdego pliku `.html`.

Po scaleniu zmian do gałęzi `main` automatycznie aktualizuje się tylko podgląd GitHub Pages (zwykle w 1–2 minuty).

**Strona działa na https://wuu.design** (hosting IQhost, wgrana ręcznie 16.12.2026 z commita a56c8ce). Zmiany z repo trafiają tam osobno, po zgodzie właściciela, według listy w `HOSTING.md`. Pliki `hosting/.htaccess` i `hosting/.user.ini` wgrywa się do katalogu głównego strony na serwerze (folder `cgi-bin` zostaje). Każda podstrona ma `rel="canonical"` na adres wuu.design, żeby podgląd nie konkurował z główną stroną w wyszukiwarkach.

## Formularze

Zgłoszenia wysyła własny skrypt `wyslij.php` (PHP 8.2 na hostingu IQhost) na
**info@wuu.design**. Działa tylko na wuu.design. W podglądzie GitHub Pages formularz
pokazuje komunikat, że wysyłka działa dopiero na wuu.design (nic nie jest wysyłane).
Lista plików do wgrania na hosting: `HOSTING.md`. Test skryptu: `testy/test-formularz.php`.

## Dane do uzupełnienia (powierzchnie, lata, zakresy, terminy, opinia)

Wpisz je w pliku `dane-strony.js`. Puste pole nic nie pokazuje na stronie, a po wpisaniu
wartości pojawia się samo, na wszystkich podstronach.

## Podgląd na komputerze

W folderze projektu: `python -m http.server`, potem otwórz http://localhost:8000.

Folder `projekt-claude-design/` to stara kopia projektu. Nie jest publikowany.
