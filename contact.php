<?php
declare(strict_types=1);
// Euro Nexusion inquiries for Hostinger PHP hosting.
// Uses the hosting mail transport; switch to authenticated SMTP before high-volume production.
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');

function reply(int $code, string $message): never {
    http_response_code($code);
    echo json_encode(['ok' => $code === 200, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, 'method_not_allowed');
}
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 12000) reply(413, 'too_large');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $host = strtolower((string)parse_url($origin, PHP_URL_HOST));
    $serverHost = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
    if ($host === '' || $host !== $serverHost) reply(403, 'invalid_origin');
}
$get = static function (string $key, int $max): string {
    $value = $_POST[$key] ?? '';
    if (!is_string($value)) return '';
    $value = trim(strip_tags(str_replace("\0", '', $value)));
    if (strlen($value) > $max) return '';
    return $value;
};
if ($get('bot-field', 400) !== '') reply(400, 'invalid_request');
if ($get('form-name', 60) !== 'inquiry') reply(400, 'invalid_form');
if ($get('privacy_read', 10) !== 'yes') reply(400, 'privacy_ack_required');
$name = $get('name', 100);
$company = $get('company', 120);
$email = $get('email', 200);
$subject = $get('subject', 140);
$message = $get('message', 4000);
if (strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($message) < 10) reply(422, 'validation_failed');
if (preg_match('/[\r\n]/', $email)) reply(422, 'invalid_email');
if ($subject === '') $subject = 'B2B-Anfrage über die Website';
$subject = trim(preg_replace('/[\r\n]+/', ' ', $subject));
$name = trim(preg_replace('/[\r\n]+/', ' ', $name));
$company = trim(preg_replace('/[\r\n]+/', ' ', $company));

// Throttle repeated requests from the same client without storing raw IP addresses.
$key = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? 'unknown') . '|euro-nexusion-inquiry');
$path = sys_get_temp_dir() . '/en-inquiry-' . $key . '.lock';
$handle = @fopen($path, 'c+');
if ($handle !== false) {
    flock($handle, LOCK_EX);
    $last = (int)stream_get_contents($handle);
    if (time() - $last < 90) {
        flock($handle, LOCK_UN);
        fclose($handle);
        reply(429, 'slow_down');
    }
    rewind($handle);
    ftruncate($handle, 0);
    fwrite($handle, (string)time());
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
}

// Build a responsive, self-contained email with a plain-text fallback.
$escape = static fn(string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$stamp = (new DateTimeImmutable('now', new DateTimeZone('Europe/Berlin')))->format('d.m.Y · H:i');
$reference = 'ENX-' . strtoupper(bin2hex(random_bytes(5)));
$companyLabel = $company !== '' ? $company : 'Nicht angegeben';
$plain = "NEUE WEBSITE-ANFRAGE | EURO NEXUSION\n"
       . "Referenz: {$reference}\nEingang: {$stamp} Uhr (Deutschland)\n\n"
       . "Name: {$name}\nUnternehmen: {$companyLabel}\nE-Mail: {$email}\nBetreff: {$subject}\n\n"
       . "Nachricht:\n{$message}\n\nQuelle: https://euro-nexusion.de/\n";
$rows = '';
foreach (['Name' => $name, 'Unternehmen' => $companyLabel, 'E-Mail' => $email, 'Betreff' => $subject] as $label => $value) {
    $rows .= '<tr><td width="31%" style="padding:14px 12px;border-bottom:1px solid #e4ecf7;color:#526682;font-size:13px;font-weight:bold;vertical-align:top;">'
          . $escape($label) . '</td><td style="padding:14px 12px;border-bottom:1px solid #e4ecf7;color:#142d50;font-size:15px;word-break:break-word;vertical-align:top;">'
          . $escape($value) . '</td></tr>';
}
$logoFile = __DIR__ . '/assets/images/view-enterprise-mail-logo.png';
$logo = is_readable($logoFile) ? file_get_contents($logoFile) : false;
$logoMarkup = $logo !== false
    ? '<img src="cid:view-enterprise-logo@euro-nexusion.de" width="220" alt="View Enterprise" style="display:block;width:220px;max-width:100%;height:auto;margin:0 auto;border:0;">'
    : '<span style="font-size:23px;font-weight:bold;color:#10294c;">View Enterprise</span>';
$html = '<!doctype html><html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Neue Website-Anfrage</title></head>'
      . '<body style="margin:0;padding:0;background:#edf3fa;font-family:Arial,Helvetica,sans-serif;color:#142d50;">'
      . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#edf3fa;"><tr><td align="center" style="padding:24px 12px;">'
      . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px;background:#ffffff;border:1px solid #dce8f6;border-radius:14px;overflow:hidden;">'
      . '<tr><td align="center" style="padding:0 24px;background:#ffffff;">' . $logoMarkup . '</td></tr>'
      . '<tr><td style="background:#1059c7;padding:28px 30px;color:#ffffff;border-top:5px solid #28b9e8;">'
      . '<div style="font-size:11px;font-weight:bold;letter-spacing:2px;color:#d9efff;">EURO NEXUSION &nbsp; / &nbsp; KONTAKT</div>'
      . '<h1 style="font-size:27px;line-height:1.2;margin:13px 0 9px;color:#ffffff;">Neue Website-Anfrage</h1>'
      . '<p style="font-size:15px;line-height:1.5;margin:0;color:#e3efff;">Eine neue Nachricht ist über das Kontaktformular eingegangen.</p></td></tr>'
      . '<tr><td style="padding:22px 26px 8px;">'
      . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f7ff;border:1px solid #dbe9fb;border-radius:8px;"><tr><td style="padding:12px;color:#1255ab;font-size:12px;"><strong>REFERENZ</strong><br><span style="font-size:14px;color:#142d50;">' . $reference . '</span></td><td align="right" style="padding:12px;color:#1255ab;font-size:12px;"><strong>EINGANG</strong><br><span style="font-size:14px;color:#142d50;">' . $escape($stamp) . ' Uhr</span></td></tr></table>'
      . '<h2 style="margin:24px 0 8px;font-size:17px;color:#10294c;">Kontaktdaten</h2>'
      . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">' . $rows . '</table>'
      . '<h2 style="margin:24px 0 10px;font-size:17px;color:#10294c;">Nachricht</h2>'
      . '<div style="padding:18px;border-left:4px solid #1464dd;background:#f4f8ff;color:#203856;line-height:1.65;font-size:15px;word-break:break-word;">' . nl2br($escape($message), false) . '</div>'
      . '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 18px;"><tr><td bgcolor="#1059c7" style="border-radius:8px;"><a href="mailto:' . $escape($email) . '" style="display:inline-block;padding:13px 22px;background:#1059c7;border-radius:8px;color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;">Anfrage beantworten &nbsp; &#8594;</a></td></tr></table>'
      . '</td></tr><tr><td style="padding:22px 26px;background:#10294c;color:#c9dcf5;font-size:12px;line-height:1.65;"><strong style="color:#ffffff;font-size:14px;">Euro Nexusion</strong><br>Automatische Benachrichtigung aus dem Website-Kontaktformular.<br><a href="https://euro-nexusion.de/" style="color:#93cdff;text-decoration:none;">euro-nexusion.de</a> &nbsp; | &nbsp; info@euro-nexusion.de</td></tr>'
      . '</table></td></tr></table></body></html>';

$boundary = 'enx-alt-' . bin2hex(random_bytes(16));
$related = 'enx-rel-' . bin2hex(random_bytes(16));
$crlf = "\r\n";
$encode = static fn(string $value): string => chunk_split(base64_encode($value), 76, "\r\n");
$body = '--' . $boundary . $crlf
      . 'Content-Type: text/plain; charset=UTF-8' . $crlf
      . 'Content-Transfer-Encoding: base64' . $crlf . $crlf . $encode($plain)
      . '--' . $boundary . $crlf;
if ($logo !== false) {
    $body .= 'Content-Type: multipart/related; boundary="' . $related . '"; type="text/html"' . $crlf . $crlf
          . '--' . $related . $crlf;
}
$body .= 'Content-Type: text/html; charset=UTF-8' . $crlf
      . 'Content-Transfer-Encoding: base64' . $crlf . $crlf . $encode($html);
if ($logo !== false) {
    $body .= '--' . $related . $crlf
          . 'Content-Type: image/png; name="view-enterprise-logo.png"' . $crlf
          . 'Content-Transfer-Encoding: base64' . $crlf
          . 'Content-ID: <view-enterprise-logo@euro-nexusion.de>' . $crlf
          . 'Content-Disposition: inline; filename="view-enterprise-logo.png"' . $crlf . $crlf
          . $encode($logo) . '--' . $related . '--' . $crlf;
}
$body .= '--' . $boundary . '--' . $crlf;
$headers = [
    'From' => 'Euro Nexusion Website <info@euro-nexusion.de>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'multipart/alternative; boundary="' . $boundary . '"',
    'X-Mailer' => 'Euro Nexusion Website',
];
if (!function_exists('mail')) reply(503, 'mail_unavailable');
$mailSubject = '[Euro Nexusion] ' . $subject;
if (function_exists('mb_encode_mimeheader')) {
    $mailSubject = mb_encode_mimeheader($mailSubject, 'UTF-8', 'B', "\r\n", 9);
}
$accepted = @mail('info@euro-nexusion.de', $mailSubject, $body, $headers);
if (!$accepted) reply(503, 'mail_failed');
// Acceptance by the mail transport is not a guarantee of inbox delivery.
reply(200, 'accepted_for_delivery');
