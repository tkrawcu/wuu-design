<?php
// Test wyslij.php bez wysyłania prawdziwych maili: wysyłka jest podstawiona.
// Uruchomienie: php testy/test-formularz.php  (z katalogu głównego projektu)
define('WUU_FORM_TEST', true);
require __DIR__ . '/../wyslij.php';

$fail = 0; $n = 0;
function check(string $name, bool $cond): void { global $fail, $n; $n++; if (!$cond) { $fail++; echo "BŁĄD: $name\n"; } }

$sent = [];
$ok = function ($to, $s, $b, $h) use (&$sent) { $sent[] = compact('to', 's', 'b', 'h'); return true; };
$bad = function () { return false; };
$dir = sys_get_temp_dir() . '/wuu-test-' . bin2hex(random_bytes(4)); mkdir($dir);
$srv = ['REQUEST_METHOD' => 'POST', 'HTTP_ORIGIN' => 'https://wuu.design', 'REMOTE_ADDR' => '203.0.113.5'];
$post = ['imie' => 'Jan Kowalski', 'telefon' => '+48 780 424 519', 'email' => 'jan@example.com', 'budzet' => '100 000 – 250 000 zł',
  'powierzchnia' => '50–100 m²', 'potrzeby' => ['Projekt wnętrz', 'Meble na wymiar'], 'opis' => "Dom\nw Opolu", 'zgoda' => 'on', 'zrodlo' => 'Formularz – index'];
$t = 1000000;
$run = function (array $s, array $p, array $f = [], $sender = null, $tt = null) use ($dir, &$t, $ok) {
  return wuu_process($s, $p, $f, $sender ?? $ok, $dir, $tt ?? ($t += 1000), WUU_HOSTS, false);
};

// poprawne zgłoszenie
[$st, $r] = $run($srv, $post);
check('sukces 200', $st === 200 && $r['ok'] === true);
check('1 mail na info@', count($sent) === 1 && $sent[0]['to'] === 'info@wuu.design');
check('Reply-To klienta', str_contains($sent[0]['h'], 'Reply-To: jan@example.com'));
check('From w domenie', str_contains($sent[0]['h'], 'From: formularz@wuu.design'));
$body = base64_decode(str_replace("\r\n", '', $sent[0]['b']));
check('treść zawiera budżet i opis', str_contains($body, 'Przewidywany budżet: 100 000 – 250 000 zł') && str_contains($body, "Dom\nw Opolu"));
check('treść zawiera potrzeby', str_contains($body, 'Projekt wnętrz, Meble na wymiar'));

// pola puste = nie trafiają do maila
check('brak pustych etykiet', !str_contains($body, 'Etap inwestycji'));

// wstrzyknięcie nagłówków
foreach (["a@b.pl\r\nBcc: x@y.pl", "a@b.pl\nBcc: x@y.pl", "a@b.pl%0d%0aBcc:x@y.pl", 'a b@c.pl'] as $e) {
  $sent = []; [$st] = $run($srv, ['email' => $e] + $post);
  check('odrzucony e-mail ' . json_encode($e), $st === 400 && $sent === []);
}
$sent = []; [$st] = $run($srv, ['imie' => "Jan\r\nBcc: x@y.pl"] + $post);
check('imię z CRLF nie trafia do nagłówków', $st === 200 && !str_contains($sent[0]['h'], 'Bcc') && !str_contains($sent[0]['s'], 'Bcc'));

// walidacja
$sent = []; [$st] = $run($srv, ['etap' => 'Zakup działki'] + $post); check('etap Zakup działki przechodzi i trafia do maila', $st === 200 && str_contains(base64_decode(str_replace("\r\n", '', $sent[0]['b'])), 'Etap inwestycji: Zakup działki'));
[$st] = $run($srv, ['etap' => 'Działka'] + $post); check('stara wartość Działka odrzucona', $st === 400);
[$st] = $run($srv, ['imie' => ''] + $post); check('brak imienia', $st === 400);
[$st] = $run($srv, ['telefon' => 'abc'] + $post); check('zły telefon', $st === 400);
[$st] = $run($srv, ['zgoda' => ''] + $post); check('brak potwierdzenia', $st === 400);
[$st] = $run($srv, ['budzet' => 'milion'] + $post); check('budżet spoza listy', $st === 400);
[$st] = $run($srv, ['potrzeby' => ['hack']] + $post); check('potrzeby spoza listy', $st === 400);
[$st] = $run($srv, ['opis' => str_repeat('a', 3001)] + $post); check('za długi opis', $st === 400);
[$st] = $run($srv, ['opis' => str_repeat('ą', 3000)] + $post); check('opis 3000 znaków (wielobajtowe) przechodzi', $st === 200);
[$st] = $run($srv, ['imie' => ['x']] + $post); check('tablica zamiast tekstu', $st === 400);
[$st] = $run($srv, ['imie' => "\xff\xfe"] + $post); check('zły UTF-8', $st === 400);

// metoda, domena, pułapka
[$st] = $run(['REQUEST_METHOD' => 'GET'] + $srv, $post); check('GET odrzucony', $st === 405);
[$st] = $run(['HTTP_ORIGIN' => 'https://evil.example'] + $srv, $post); check('obca domena', $st === 403);
[$st] = $run(['HTTP_ORIGIN' => 'https://wuu.design.evil.example'] + $srv, $post); check('domena z doklejką', $st === 403);
[$st] = $run(['HTTP_ORIGIN' => 'null'] + $srv, $post); check('Origin null', $st === 403);
$noOrigin = $srv; unset($noOrigin['HTTP_ORIGIN']);
[$st] = $run($noOrigin, $post); check('brak Origin i Referer', $st === 403);
[$st] = $run(['HTTP_REFERER' => 'https://www.wuu.design/kontakt.html'] + $noOrigin, $post); check('Referer z własnej domeny', $st === 200);
$sent = []; [$st] = $run($srv, ['firma_www' => 'http://spam'] + $post); check('pułapka', $st === 400 && $sent === []);
[$st] = $run(['CONTENT_LENGTH' => '99999999'] + $srv, []); check('za duże żądanie', $st === 413);

// brak potwierdzenia z serwera poczty
[$st, $r] = $run($srv, $post, [], $bad); check('błąd poczty => 500, brak ok', $st === 500 && $r['ok'] === false && str_contains($r['error'], 'info@wuu.design'));
[$st, $r] = $run($srv, $post, [], function () { throw new RuntimeException('x'); }); check('wyjątek poczty => 500', $st === 500);

// załączniki
function upload(string $bytes, string $name = 'x.bin'): array {
  $tmp = tempnam(sys_get_temp_dir(), 'wuu'); file_put_contents($tmp, $bytes);
  return ['zalacznik' => ['name' => $name, 'tmp_name' => $tmp, 'error' => UPLOAD_ERR_OK, 'size' => strlen($bytes)]];
}
$sent = []; [$st] = $run($srv, $post, upload("%PDF-1.4\nabc", 'rzut.exe'));
check('PDF przechodzi (typ po zawartości, nie po nazwie)', $st === 200 && str_contains($sent[0]['h'], 'multipart/mixed') && str_contains($sent[0]['b'], 'zalacznik.pdf') && !str_contains($sent[0]['b'], 'rzut.exe'));
foreach ([["\xFF\xD8\xFF\xE0abc", 'jpg'], ["\x89PNG\r\n\x1a\nabc", 'png'], ["RIFF\x00\x00\x00\x00WEBPabc", 'webp']] as [$b, $ext]) {
  $sent = []; [$st] = $run($srv, $post, upload($b)); check("$ext przechodzi", $st === 200 && str_contains($sent[0]['b'], "zalacznik.$ext"));
}
$sent = []; [$st] = $run($srv, $post, upload("MZ\x90\x00exe", 'rzut.pdf')); check('exe udające pdf odrzucone', $st === 400 && $sent === []);
[$st] = $run($srv, $post, upload("<?php echo 1;", 'a.jpg')); check('php udające jpg odrzucone', $st === 400);
[$st] = $run($srv, $post, upload('%PDF-' . str_repeat('a', WUU_MAX_FILE))); check('za duży plik', $st === 400);
[$st] = $run($srv, $post, ['zalacznik' => ['name' => '', 'tmp_name' => '', 'error' => UPLOAD_ERR_NO_FILE, 'size' => 0]]); check('brak pliku jest ok', $st === 200);
[$st] = $run($srv, $post, ['zalacznik' => ['name' => 'a', 'tmp_name' => '', 'error' => UPLOAD_ERR_INI_SIZE, 'size' => 0]]); check('limit PHP => komunikat', $st === 400);
// dane klienta nie zostają na dysku (poza licznikami)
foreach (glob($dir . '/*') as $f) { check('licznik nie zawiera danych', !str_contains(file_get_contents($f), 'Kowalski') && !str_contains(file_get_contents($f), 'example.com')); }

// limit częstotliwości (osobny adres IP)
$srv2 = ['REMOTE_ADDR' => '198.51.100.9'] + $srv; $codes = [];
for ($i = 0; $i < 7; $i++) { [$c] = wuu_process($srv2, $post, [], $ok, $dir, 5000 + $i, WUU_HOSTS, false); $codes[] = $c; }
check('limit: 5 przyjętych, potem 429', $codes === [200, 200, 200, 200, 200, 429, 429]);
[$c] = wuu_process($srv2, $post, [], $ok, $dir, 5000 + WUU_RATE_WINDOW + 10, WUU_HOSTS, false); check('limit wygasa', $c === 200);

echo $fail === 0 ? "OK: $n sprawdzeń zaliczonych\n" : "NIEZALICZONE: $fail z $n\n";
exit($fail === 0 ? 0 : 1);
