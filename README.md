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
* `site.js` to zachowanie strony (slajdy, zakładki, filtry, formularze), `site.css`
  to poprawki dla telefonów. Główne style są na początku każdego pliku `.html`.

Po scaleniu zmian do gałęzi `main` strona publikuje się sama (zwykle w 1–2 minuty).

## Formularze

Zgłoszenia trafiają na **info@wuu.design** przez darmową usługę
[FormSubmit](https://formsubmit.co). Pierwsze wysłane zgłoszenie uruchamia mail
aktywacyjny na tę skrzynkę. Trzeba w nim kliknąć link potwierdzający, inaczej
kolejne zgłoszenia nie będą dochodzić.

## Podgląd na komputerze

W folderze projektu: `python -m http.server`, potem otwórz http://localhost:8000.

Folder `projekt-claude-design/` to stara kopia projektu. Nie jest publikowany.
