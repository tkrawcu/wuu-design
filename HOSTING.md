# Pliki do wgrania na hosting (IQhost, wuu.design)

Wgrywać ręcznie, dopiero po zgodzie właściciela na publikację pod wuu.design.
Do katalogu głównego strony (np. `public_html`):

- `index.html`, `pod-klucz.html`, `wnetrza.html`, `meble.html`, `realizacje.html`, `proces.html`, `kontakt.html`, `polityka-prywatnosci.html`
- `site.css`, `site.js`, `dane-strony.js`
- `wyslij.php` (obsługa formularzy; wymaga PHP 8.2 i działającej funkcji `mail()`)
- `assets/` (cały folder: zdjęcia, filmy, kafelki mapy)
- `.user.ini` (z katalogu `hosting/`; podnosi limit przesyłanych plików do 6 MB. Jeśli hosting go ignoruje, ustaw `upload_max_filesize` = 6M i `post_max_size` = 8M w panelu DirectAdmin: Wybór wersji PHP / ustawienia PHP)

NIE wgrywać: `testy/`, `projekt-claude-design/`, `README.md`, `HOSTING.md`, `.github/`, `.git*`.

## Po wgraniu sprawdzić

1. Otworzyć `https://wuu.design/wyslij.php` w przeglądarce: ma pokazać komunikat „Dozwolona jest tylko wysyłka formularza” (kod 405), a nie kod PHP ani pustą stronę.
2. Wysłać jedno zgłoszenie testowe ze strony (z załącznikiem PDF) i sprawdzić, że dochodzi na info@wuu.design z adresem klienta w polu „Odpowiedz” (Reply-To).
3. Jeśli zgłoszenie nie dochodzi: sprawdzić, czy skrzynka `formularz@wuu.design` nie jest wymagana przez hosting jako nadawca (w razie potrzeby utworzyć ją w panelu albo zmienić `WUU_FROM` na początku `wyslij.php` na istniejący adres w domenie wuu.design), oraz folder spam.
