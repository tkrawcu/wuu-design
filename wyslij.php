<?php
/**
 * WUU.DESIGN: odbiór zgłoszeń z formularzy i wysyłka e-mailem na info@wuu.design.
 *
 * Bez zewnętrznych zależności (tylko wbudowana funkcja mail() z PHP 8.x).
 * Niczego z danych klienta nie zapisuje na stałe ani w logach. Załącznik jest
 * tylko wczytany do pamięci i dołączony do wiadomości.
 *
 * Do testów (bez wysyłania prawdziwych maili) zdefiniuj stałą WUU_FORM_TEST
 * przed dołączeniem tego pliku i wywołuj wuu_process() z własną funkcją wysyłki.
 */
declare(strict_types=1);

const WUU_TO = 'info@wuu.design';
const WUU_FROM = 'formularz@wuu.design';
const WUU_HOSTS = ['wuu.design', 'www.wuu.design'];   // z jakich domen wolno wysyłać
const WUU_SUBJECT = 'Nowe zgłoszenie ze strony WUU.DESIGN';
const WUU_MAX_FILE = 5 * 1024 * 1024;                  // 5 MB
const WUU_RATE_MAX = 5;                                // tyle zgłoszeń...
const WUU_RATE_WINDOW = 600;                           // ...na adres w ciągu 10 minut
const WUU_CONTACT = 'Zadzwoń: +48 780 424 519 lub napisz: info@wuu.design.';

/** Dozwolone wartości pól wyboru (muszą zgadzać się z formularzami na stronie). */
function wuu_lists(): array
{
    return [
        'rodzaj' => ['Dom', 'Mieszkanie', 'Lokal komercyjny', 'Inne'],
        'usluga' => ['Realizacja pod klucz', 'Projekt wnętrz', 'Meble na wymiar', 'Zarządzanie i nadzór', 'Projekt architektoniczny'],
        'potrzeby' => ['Realizacja pod klucz', 'Projekt wnętrz', 'Meble na wymiar', 'Zarządzanie i nadzór', 'Projekt architektoniczny'],
        'powierzchnia' => ['do 50 m²', '50–100 m²', '100–200 m²', 'powyżej 200 m²'],
        'budzet' => ['do 100 000 zł', '100 000 – 250 000 zł', '250 000 – 500 000 zł', 'powyżej 500 000 zł'],
        'etap' => ['Zakup działki', 'Projekt budowlany', 'Stan surowy', 'Stan deweloperski', 'Remont', 'Przebudowa lub zmiana funkcji budynku'],
        'termin' => ['Do 3 miesięcy', '3–6 miesięcy', '6–12 miesięcy', 'Później'],
    ];
}

/** Pola w kolejności, w jakiej trafią do wiadomości: klucz => [etykieta, maks. długość, wymagane]. */
function wuu_fields(): array
{
    return [
        'imie' => ['Imię i nazwisko', 100, true],
        'telefon' => ['Telefon', 25, true],
        'email' => ['E-mail', 150, true],
        'rodzaj' => ['Rodzaj inwestycji', 60, false],
        'usluga' => ['Czego potrzebuje', 60, false],
        'potrzeby' => ['Czego potrzebuje (zaznaczone)', 400, false],
        'lokalizacja' => ['Lokalizacja inwestycji', 120, false],
        'powierzchnia' => ['Powierzchnia', 60, false],
        'budzet' => ['Przewidywany budżet', 60, false],
        'etap' => ['Etap inwestycji', 60, false],
        'termin' => ['Planowany termin rozpoczęcia', 60, false],
        'odpowiedzi' => ['Odpowiedzi z porównania', 600, false],
        'opis' => ['Opis inwestycji', 3000, false],
        'zrodlo' => ['Źródło (podstrona)', 80, false],
    ];
}

/** Czyści tekst z pola: poprawne UTF-8, bez znaków sterujących. Zwraca null, gdy tekst jest niepoprawny. */
function wuu_clean($value, bool $multiline = false): ?string
{
    if (!is_string($value)) {
        return '';
    }
    if (!mb_check_encoding($value, 'UTF-8')) {
        return null;
    }
    $value = str_replace(["\r\n", "\r"], "\n", $value);
    $pattern = $multiline ? '/[^\P{C}\n\t]+/u' : '/\p{C}+/u';
    $value = preg_replace($pattern, ' ', $value);
    return $value === null ? null : trim($value);
}

/**
 * Sprawdza dane z formularza po stronie serwera.
 * Zwraca [komunikat błędu lub null, uporządkowane dane].
 */
function wuu_validate(array $post): array
{
    $lists = wuu_lists();
    $data = [];
    foreach (wuu_fields() as $key => [$label, $max, $required]) {
        if ($key === 'potrzeby') {
            $raw = $post['potrzeby'] ?? [];
            if (!is_array($raw)) {
                return ['Formularz zawiera niepoprawne dane.', []];
            }
            $picked = [];
            foreach ($raw as $item) {
                if (!is_string($item) || !in_array($item, $lists['potrzeby'], true)) {
                    return ['Formularz zawiera niepoprawne dane.', []];
                }
                $picked[$item] = true;
            }
            $data[$key] = implode(', ', array_keys($picked));
            continue;
        }
        $value = wuu_clean($post[$key] ?? '', $key === 'opis');
        if ($value === null) {
            return ['Formularz zawiera niepoprawne znaki.', []];
        }
        if ($required && $value === '') {
            return ['Uzupełnij imię i nazwisko, telefon i e-mail.', []];
        }
        if (mb_strlen($value, 'UTF-8') > $max) {
            return ['Pole „' . $label . '" jest za długie.', []];
        }
        if ($value !== '' && isset($lists[$key]) && !in_array($value, $lists[$key], true)) {
            return ['Formularz zawiera niepoprawne dane.', []];
        }
        $data[$key] = $value;
    }
    if (!preg_match('/^\+?[0-9][0-9 ()\-]{6,24}$/', $data['telefon'])) {
        return ['Sprawdź numer telefonu.', []];
    }
    if (
        !preg_match('/^[^@\s]+@[^@\s]+\.[^@\s]+$/', $data['email'])
        || filter_var($data['email'], FILTER_VALIDATE_EMAIL) === false
    ) {
        return ['Sprawdź adres e-mail.', []];
    }
    if (($post['zgoda'] ?? '') === '') {
        return ['Zaznacz, że zapoznałeś(-aś) się z Polityką prywatności.', []];
    }
    return [null, $data];
}

/** Rozpoznaje typ pliku po zawartości (nie po nazwie ani deklaracji przeglądarki). */
function wuu_detect_type(string $bytes): ?array
{
    if (strncmp($bytes, '%PDF-', 5) === 0) {
        return ['application/pdf', 'pdf'];
    }
    if (strncmp($bytes, "\xFF\xD8\xFF", 3) === 0) {
        return ['image/jpeg', 'jpg'];
    }
    if (strncmp($bytes, "\x89PNG\r\n\x1a\n", 8) === 0) {
        return ['image/png', 'png'];
    }
    if (strlen($bytes) >= 12 && substr($bytes, 0, 4) === 'RIFF' && substr($bytes, 8, 4) === 'WEBP') {
        return ['image/webp', 'webp'];
    }
    return null;
}

/**
 * Wczytuje załącznik do pamięci. Zwraca [komunikat błędu lub null, załącznik lub null].
 * $checkUpload = false tylko w testach (plik nie pochodzi z prawdziwego uploadu).
 */
function wuu_attachment(array $files, bool $checkUpload = true): array
{
    $file = $files['zalacznik'] ?? null;
    if (!is_array($file) || !isset($file['error'])) {
        return [null, null];
    }
    if (is_array($file['error'])) {
        return ['Dołącz tylko jeden plik.', null];
    }
    $error = (int) $file['error'];
    if ($error === UPLOAD_ERR_NO_FILE) {
        return [null, null];
    }
    if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
        return ['Plik jest za duży (limit 5 MB).', null];
    }
    if ($error !== UPLOAD_ERR_OK) {
        return ['Nie udało się odebrać pliku. Spróbuj ponownie lub wyślij zgłoszenie bez pliku.', null];
    }
    $tmp = (string) ($file['tmp_name'] ?? '');
    if ($tmp === '' || ($checkUpload && !is_uploaded_file($tmp))) {
        return ['Nie udało się odebrać pliku.', null];
    }
    $size = (int) ($file['size'] ?? 0);
    if ($size > WUU_MAX_FILE) {
        return ['Plik jest za duży (limit 5 MB).', null];
    }
    $bytes = @file_get_contents($tmp, false, null, 0, WUU_MAX_FILE + 1);
    if ($bytes === false || $bytes === '') {
        return [null, null];
    }
    if (strlen($bytes) > WUU_MAX_FILE) {
        return ['Plik jest za duży (limit 5 MB).', null];
    }
    $type = wuu_detect_type($bytes);
    if ($type === null) {
        return ['Dozwolone pliki: PDF, JPG, PNG i WebP.', null];
    }
    return [null, ['mime' => $type[0], 'name' => 'zalacznik.' . $type[1], 'data' => $bytes]];
}

/** Składa nagłówki i treść wiadomości (UTF-8, base64, ewentualnie z załącznikiem). */
function wuu_build_message(array $data, ?array $attachment, string $boundaryId): array
{
    $lines = [WUU_SUBJECT, ''];
    foreach (wuu_fields() as $key => [$label]) {
        $value = $data[$key] ?? '';
        if ($value === '') {
            continue;
        }
        $lines[] = $key === 'opis' ? $label . ":\n" . $value : $label . ': ' . $value;
    }
    if ($attachment !== null) {
        $lines[] = 'Załącznik: dołączony do wiadomości (' . $attachment['name'] . ')';
    }
    $text = rtrim(chunk_split(base64_encode(implode("\n", $lines)), 76, "\r\n"));

    $headers = [
        'From: ' . WUU_FROM,
        'Reply-To: ' . $data['email'],
        'MIME-Version: 1.0',
        'Message-ID: <' . $boundaryId . '@wuu.design>',
    ];
    if ($attachment === null) {
        $headers[] = 'Content-Type: text/plain; charset=UTF-8';
        $headers[] = 'Content-Transfer-Encoding: base64';
        $body = $text;
    } else {
        $boundary = 'wuu_' . $boundaryId;
        $headers[] = 'Content-Type: multipart/mixed; boundary="' . $boundary . '"';
        $body = '--' . $boundary . "\r\n"
            . "Content-Type: text/plain; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . $text . "\r\n"
            . '--' . $boundary . "\r\n"
            . 'Content-Type: ' . $attachment['mime'] . '; name="' . $attachment['name'] . "\"\r\n"
            . "Content-Transfer-Encoding: base64\r\n"
            . 'Content-Disposition: attachment; filename="' . $attachment['name'] . "\"\r\n\r\n"
            . rtrim(chunk_split(base64_encode($attachment['data']), 76, "\r\n")) . "\r\n"
            . '--' . $boundary . "--\r\n";
    }
    $subject = '=?UTF-8?B?' . base64_encode(WUU_SUBJECT) . '?=';
    return [$subject, implode("\r\n", $headers), $body];
}

/** Czy żądanie przyszło z własnej domeny (nagłówek Origin, a gdy go brak, Referer). */
function wuu_origin_ok(array $server, array $hosts): bool
{
    $from = (string) ($server['HTTP_ORIGIN'] ?? '');
    if ($from === '') {
        $from = (string) ($server['HTTP_REFERER'] ?? '');
    }
    if ($from === '') {
        return false;
    }
    $host = parse_url($from, PHP_URL_HOST);
    $scheme = parse_url($from, PHP_URL_SCHEME);
    return is_string($host) && in_array(strtolower($host), $hosts, true)
        && in_array($scheme, ['http', 'https'], true);
}

/**
 * Prosty limit częstotliwości. W pliku tymczasowym trzymamy tylko skrót adresu IP
 * i czasy ostatnich prób; pliki starsze niż okno limitu są usuwane.
 */
function wuu_rate_ok(string $ip, string $dir, int $now): bool
{
    if (!is_dir($dir) || !is_writable($dir)) {
        return true; // brak miejsca na liczniki: nie blokujemy klientów
    }
    $file = $dir . '/wuu-rl-' . substr(hash('sha256', $ip . '|' . __FILE__), 0, 32);
    $times = [];
    $raw = is_file($file) ? @file_get_contents($file) : '';
    foreach (explode(',', (string) $raw) as $t) {
        if (ctype_digit($t) && $now - (int) $t < WUU_RATE_WINDOW) {
            $times[] = (int) $t;
        }
    }
    if (mt_rand(1, 50) === 1) {
        foreach (glob($dir . '/wuu-rl-*') ?: [] as $old) {
            if ($now - (int) @filemtime($old) > WUU_RATE_WINDOW) {
                @unlink($old);
            }
        }
    }
    if (count($times) >= WUU_RATE_MAX) {
        return false;
    }
    $times[] = $now;
    @file_put_contents($file, implode(',', $times), LOCK_EX);
    return true;
}

/**
 * Cała obsługa żądania. Zwraca [kod HTTP, odpowiedź]. Nie dotyka globalnych zmiennych,
 * więc da się ją testować. $sender(string $to, string $subject, string $body, string $headers): bool
 */
function wuu_process(
    array $server,
    array $post,
    array $files,
    callable $sender,
    string $rateDir,
    int $now,
    array $hosts = WUU_HOSTS,
    bool $checkUpload = true
): array {
    if (($server['REQUEST_METHOD'] ?? '') !== 'POST') {
        return [405, ['ok' => false, 'error' => 'Dozwolona jest tylko wysyłka formularza.']];
    }
    if (!wuu_origin_ok($server, $hosts)) {
        return [403, ['ok' => false, 'error' => 'Formularz można wysłać tylko ze strony wuu.design.']];
    }
    if ($post === [] && (int) ($server['CONTENT_LENGTH'] ?? 0) > 0) {
        return [413, ['ok' => false, 'error' => 'Zgłoszenie jest za duże. Dołącz mniejszy plik (limit 5 MB).']];
    }
    if (($post['firma_www'] ?? '') !== '') {   // pole-pułapka: człowiek go nie widzi
        return [400, ['ok' => false, 'error' => 'Nie udało się wysłać zgłoszenia. ' . WUU_CONTACT]];
    }
    if (!wuu_rate_ok((string) ($server['REMOTE_ADDR'] ?? ''), $rateDir, $now)) {
        return [429, ['ok' => false, 'error' => 'Wysłano zbyt wiele zgłoszeń. Spróbuj za kilka minut. ' . WUU_CONTACT]];
    }
    [$error, $data] = wuu_validate($post);
    if ($error !== null) {
        return [400, ['ok' => false, 'error' => $error]];
    }
    [$fileError, $attachment] = wuu_attachment($files, $checkUpload);
    if ($fileError !== null) {
        return [400, ['ok' => false, 'error' => $fileError]];
    }
    [$subject, $headers, $body] = wuu_build_message($data, $attachment, bin2hex(random_bytes(12)));
    $sent = false;
    try {
        $sent = (bool) $sender(WUU_TO, $subject, $body, $headers);
    } catch (Throwable $e) {
        $sent = false;
    }
    if (!$sent) {
        error_log('wuu-formularz: serwer poczty nie przyjął wiadomości'); // bez danych klienta
        return [500, ['ok' => false, 'error' => 'Nie udało się wysłać zgłoszenia. ' . WUU_CONTACT]];
    }
    return [200, ['ok' => true]];
}

/** Wysyłka przez mail() hostingu; -f ustawia nadawcę koperty w domenie wuu.design. */
function wuu_send_mail(string $to, string $subject, string $body, string $headers): bool
{
    return mail($to, $subject, $body, $headers, '-f' . WUU_FROM);
}

if (!defined('WUU_FORM_TEST')) {
    ini_set('display_errors', '0');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    [$status, $payload] = wuu_process(
        $_SERVER,
        $_POST,
        $_FILES,
        'wuu_send_mail',
        sys_get_temp_dir(),
        time()
    );
    http_response_code($status);
    if ($status === 405) {
        header('Allow: POST');
    }
    if (stripos((string) ($_SERVER['HTTP_ACCEPT'] ?? ''), 'application/json') !== false) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    } else { // bez JavaScriptu: prosta strona z wynikiem
        header('Content-Type: text/html; charset=UTF-8');
        $text = htmlspecialchars($payload['ok'] ? 'Dziękujemy, zgłoszenie zostało wysłane.' : (string) $payload['error'], ENT_QUOTES, 'UTF-8');
        echo '<!doctype html><html lang="pl"><meta charset="utf-8"><title>WUU.DESIGN</title>'
            . '<p style="font:16px system-ui;margin:48px auto;max-width:560px">' . $text
            . '</p><p style="font:16px system-ui;margin:0 auto;max-width:560px"><a href="index.html">Wróć na stronę</a></p>';
    }
}
