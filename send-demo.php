<?php
/**
 * ============================================================================
 * AUTHZEN INTELLIGENCE — ZERO-DEPENDENCY PHP DIRECT SMTP HANDLER
 * ============================================================================
 * Works directly on standard cPanel / Apache / Nginx PHP hosting.
 * - Zero Node.js
 * - Zero Composer / external libraries
 * - Zero Database
 * - Reads SMTP credentials securely from smtp-config.php
 * ============================================================================
 */

declare(strict_types=1);

// Prevent PHP warnings/notices from leaking server paths or breaking JSON
@ini_set('display_errors', '0');
@set_time_limit(60);

header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

// Locate server-side SMTP configuration.
// Security best practice: store smtp-config.php OUTSIDE public_html (e.g. /home/<user>/private/smtp-config.php).
// Falls back to the same folder (protected by .htaccess + PHP 403 guard) if no outside file exists.
function resolve_smtp_config_path(): ?string
{
    $candidates = [];

    $envPath = getenv('AUTHZEN_SMTP_CONFIG');
    if (is_string($envPath) && trim($envPath) !== '') {
        $candidates[] = trim($envPath);
    }

    // Outside public_html (supports both public_html/ and public_html/demo/ deployments)
    $parent1 = dirname(__DIR__);
    $parent2 = dirname(__DIR__, 2);
    $candidates[] = $parent1 . '/private/smtp-config.php';
    $candidates[] = $parent2 . '/private/smtp-config.php';
    $candidates[] = $parent1 . '/smtp-config.php';
    $candidates[] = $parent2 . '/smtp-config.php';

    // Same-folder fallback
    $candidates[] = __DIR__ . '/smtp-config.php';

    foreach ($candidates as $path) {
        if (@is_file($path) && @is_readable($path)) {
            return $path;
        }
    }

    return null;
}

$configPath = resolve_smtp_config_path();
if ($configPath === null) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Missing smtp-config.php on server.']);
    exit;
}

$smtp = require $configPath;
if (!is_array($smtp)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Invalid smtp-config.php format.']);
    exit;
}

// Helper: normalize a single email string, comma-separated string, or array into valid unique emails
function normalize_email_list($raw): array
{
    $items = is_array($raw) ? $raw : explode(',', (string)$raw);
    $valid = [];
    foreach ($items as $item) {
        $email = trim(str_replace(["\r", "\n", "\0"], '', (string)$item));
        if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) !== false) {
            $key = strtolower($email);
            if (!isset($valid[$key])) {
                $valid[$key] = $email;
            }
        }
    }
    return array_values($valid);
}

// Helper: check if SMTP credentials are still placeholders
function is_smtp_configured(array $cfg): bool
{
    $host = trim((string)($cfg['host'] ?? ''));
    $user = trim((string)($cfg['username'] ?? ''));
    $pass = trim((string)($cfg['password'] ?? ''));
    $toList = normalize_email_list($cfg['to_email'] ?? '');

    if ($host === '' || $user === '' || $pass === '' || count($toList) === 0) {
        return false;
    }
    if (stripos($pass, 'YOUR_') === 0 || stripos($host, 'YOUR_') === 0 || stripos($user, 'YOUR_') === 0) {
        return false;
    }
    return true;
}

// Lightweight status probe used by the frontend status pill (never exposes credentials!)
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && ($_GET['action'] ?? '') === 'status') {
    echo json_encode([
        'success'    => true,
        'configured' => is_smtp_configured($smtp),
    ]);
    exit;
}

// Only allow POST for form submissions
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

// Same-origin / anti-CSRF verification (blocks external websites from abusing this endpoint)
function is_allowed_request_origin(array $cfg): bool
{
    $serverHost = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $serverHost = preg_replace('/:\d+$/', '', $serverHost);

    $allowedHosts = [];
    if ($serverHost !== '') {
        $allowedHosts[] = $serverHost;
    }

    $configuredOrigins = $cfg['allowed_origins'] ?? [];
    if (is_array($configuredOrigins)) {
        foreach ($configuredOrigins as $origin) {
            $parsedHost = parse_url((string)$origin, PHP_URL_HOST);
            if (is_string($parsedHost) && $parsedHost !== '') {
                $allowedHosts[] = strtolower($parsedHost);
            }
        }
    }

    $originHeader  = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    $refererHeader = trim((string)($_SERVER['HTTP_REFERER'] ?? ''));

    // If browser sent Origin or Referer, its host MUST match our site (or allowed_origins)
    $checkUrl = $originHeader !== '' ? $originHeader : $refererHeader;
    if ($checkUrl !== '') {
        $reqHost = parse_url($checkUrl, PHP_URL_HOST);
        if (!is_string($reqHost) || !in_array(strtolower($reqHost), $allowedHosts, true)) {
            return false;
        }
    }

    // Require JSON or X-Requested-With header (forces CORS preflight on cross-site browsers)
    $contentType = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
    $xRequested  = strtolower((string)($_SERVER['HTTP_X_REQUESTED_WITH'] ?? ''));
    if (strpos($contentType, 'application/json') === false && $xRequested !== 'xmlhttprequest') {
        return false;
    }

    return true;
}

if (!is_allowed_request_origin($smtp)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Forbidden request origin.']);
    exit;
}

if (!is_smtp_configured($smtp)) {
    http_response_code(503);
    echo json_encode([
        'success' => false,
        'code'    => 'SMTP_NOT_CONFIGURED',
        'message' => 'SMTP is not configured yet. Please update smtp-config.php on your server.',
    ]);
    exit;
}

// Parse JSON or form-encoded payload
$rawBody = file_get_contents('php://input');
$data = json_decode((string)$rawBody, true);
if (!is_array($data)) {
    $data = $_POST;
}

// Silent honeypot spam check
$honeypot = trim((string)($data['company_website'] ?? ''));
if ($honeypot !== '') {
    echo json_encode(['success' => true, 'message' => 'Demo request received.']);
    exit;
}

// Lightweight session cooldown (prevents rapid duplicate submits — zero database)
if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
    @session_start();
}
$now = time();
$lastSubmit = (int)($_SESSION['az_demo_last_submit'] ?? 0);
if ($lastSubmit > 0 && ($now - $lastSubmit) < 10) {
    $wait = 10 - ($now - $lastSubmit);
    http_response_code(429);
    echo json_encode([
        'success' => false,
        'message' => "Please wait {$wait} seconds before submitting another request.",
    ]);
    exit;
}

// Allowed Authzen Intelligence software platforms
$allowedProducts = [
    'altishub' => [
        'name'     => 'AltisHub',
        'category' => 'PropTech & ERP',
    ],
    'transnational-voyages' => [
        'name'     => 'Transnational Voyages',
        'category' => 'Travel Tech',
    ],
    'rayops' => [
        'name'     => 'RayOps',
        'category' => 'CloudOps & Infra',
    ],
    'primehost' => [
        'name'     => 'PrimeHost',
        'category' => 'CloudOps & Infra',
    ],
    'authzen-portal' => [
        'name'     => 'Authzen Portal',
        'category' => 'Identity & Gateways',
    ],
    'general' => [
        'name'     => 'General',
        'category' => 'Custom & Consulting',
    ],
];

// Sanitize & validate fields
function clean_header_value(string $val): string
{
    return trim(str_replace(["\r", "\n", "\0"], ' ', $val));
}

$softwareId    = trim((string)($data['software_id'] ?? ''));
$userName      = clean_header_value((string)($data['user_name'] ?? ''));
$userEmail     = clean_header_value((string)($data['user_email'] ?? ''));
$preferredDate = clean_header_value((string)($data['preferred_date'] ?? ''));
$preferredTime = clean_header_value((string)($data['preferred_time'] ?? ''));
$userNotes     = trim(str_replace("\0", '', (string)($data['user_notes'] ?? '')));
$referenceId   = clean_header_value((string)($data['reference_id'] ?? ''));

if (!isset($allowedProducts[$softwareId])) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Please select a valid software platform.']);
    exit;
}

function safe_strlen(string $val): int
{
    return function_exists('mb_strlen') ? mb_strlen($val, 'UTF-8') : strlen($val);
}

function safe_substr(string $val, int $start, int $length): string
{
    return function_exists('mb_substr') ? mb_substr($val, $start, $length, 'UTF-8') : substr($val, $start, $length);
}

if (safe_strlen($userName) < 2 || safe_strlen($userName) > 80) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Please enter a valid full name (2–80 characters).']);
    exit;
}

if (!filter_var($userEmail, FILTER_VALIDATE_EMAIL) || strlen($userEmail) > 120) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Please enter a valid email address.']);
    exit;
}

if (safe_strlen($userNotes) > 500) {
    $userNotes = safe_substr($userNotes, 0, 500);
}

if ($referenceId === '' || !preg_match('/^[A-Z0-9-]{4,20}$/', $referenceId)) {
    $referenceId = 'AZ-' . random_int(1000, 9999);
}

$product       = $allowedProducts[$softwareId];
$submittedAt   = gmdate('M j, Y · H:i') . ' UTC';
$dateDisplay   = $preferredDate !== '' ? $preferredDate : 'Not specified';
$timeDisplay   = $preferredTime !== '' ? $preferredTime : 'Flexible';
$notesDisplay  = $userNotes !== '' ? $userNotes : 'None';

// Build email content (Plain Text + Professional HTML)
$subject = "New Demo Request: {$product['name']} — {$userName} [{$referenceId}]";

$plainBody = implode("\r\n", [
    "New Software Demo Booking Request",
    "==========================================",
    "Reference ID:      {$referenceId}",
    "Software Platform: {$product['name']} ({$product['category']})",
    "Full Name:         {$userName}",
    "Email Address:     {$userEmail}",
    "Preferred Date:    {$dateDisplay}",
    "Preferred Time:    {$timeDisplay}",
    "Notes:             {$notesDisplay}",
    "Submitted At:      {$submittedAt}",
    "==========================================",
    "Reply directly to this email to contact {$userName}.",
]);

$h = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

$htmlBody = '<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>' . $h($subject) . '</title></head>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="background:#1d4ed8;padding:22px 26px;color:#ffffff;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;opacity:0.85;font-weight:600;">Authzen Intelligence · Demo Desk</div>
        <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;line-height:1.3;">New Demo Request: ' . $h($product['name']) . '</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 26px;">
        <p style="margin:0 0 18px;font-size:14.5px;color:#475569;">A visitor requested a personalized live walkthrough. Hit <strong>Reply</strong> to email them directly.</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;width:38%;">Reference ID</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:700;font-family:monospace;">' . $h($referenceId) . '</td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Software Platform</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:700;color:#2563eb;">' . $h($product['name']) . ' <span style="color:#64748b;font-weight:500;">(' . $h($product['category']) . ')</span></td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Full Name</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600;">' . $h($userName) . '</td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Email Address</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;"><a href="mailto:' . $h($userEmail) . '" style="color:#2563eb;text-decoration:none;font-weight:600;">' . $h($userEmail) . '</a></td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Preferred Date</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;">' . $h($dateDisplay) . '</td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Preferred Time</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;">' . $h($timeDisplay) . '</td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;vertical-align:top;">Notes</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;white-space:pre-line;">' . $h($notesDisplay) . '</td></tr>
          <tr><td style="padding:10px 0;color:#64748b;">Submitted</td><td style="padding:10px 0;color:#475569;">' . $h($submittedAt) . '</td></tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:14px 26px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        Sent directly via Custom SMTP · Zero database storage.
      </td>
    </tr>
  </table>
</body>
</html>';

// ============================================================================
// MINIMAL ZERO-DEPENDENCY SMTP CLIENT (SSL 465 & STARTTLS 587)
// ============================================================================
function encode_mime_header(string $text): string
{
    if (preg_match('/^[\x20-\x7E]*$/', $text)) {
        return $text;
    }
    return '=?UTF-8?B?' . base64_encode($text) . '?=';
}

function format_address(string $email, string $name = ''): string
{
    $email = clean_header_value($email);
    $name  = clean_header_value($name);
    if ($name === '') {
        return "<{$email}>";
    }
    $encoded = encode_mime_header($name);
    if (preg_match('/^[\x20-\x7E]*$/', $name)) {
        $escaped = str_replace(['\\', '"'], ['\\\\', '\\"'], $name);
        return "\"{$escaped}\" <{$email}>";
    }
    return "{$encoded} <{$email}>";
}

function smtp_read_response($socket): array
{
    $lines = [];
    $code = 0;
    while (($line = fgets($socket, 1024)) !== false) {
        $lines[] = rtrim($line, "\r\n");
        if (strlen($line) >= 3 && ctype_digit(substr($line, 0, 3))) {
            $code = (int)substr($line, 0, 3);
        }
        // Multi-line responses have '-' at index 3; final line has ' ' or ends
        if (strlen($line) < 4 || $line[3] !== '-') {
            break;
        }
    }
    return [$code, implode("\n", $lines)];
}

function smtp_command($socket, string $command, array $expectedCodes): array
{
    $written = @fwrite($socket, $command . "\r\n");
    if ($written === false) {
        throw new RuntimeException('Failed writing command to SMTP server.');
    }
    [$code, $resp] = smtp_read_response($socket);
    if (!in_array($code, $expectedCodes, true)) {
        throw new RuntimeException("SMTP rejected command (HTTP/SMTP code {$code}).");
    }
    return [$code, $resp];
}

function send_messages_via_custom_smtp(array $cfg, array $messages): array
{
    $host       = trim((string)$cfg['host']);
    $port       = (int)($cfg['port'] ?? 465);
    $encryption = strtolower(trim((string)($cfg['encryption'] ?? 'ssl')));
    $username   = (string)$cfg['username'];
    $password   = (string)$cfg['password'];
    $fromEmail  = clean_header_value((string)($cfg['from_email'] ?: $username));
    $fromName   = clean_header_value((string)($cfg['from_name'] ?? 'Demo Desk'));
    $timeout    = max(10, (int)($cfg['timeout'] ?? 45));
    $allowSelf  = (bool)($cfg['allow_self_signed'] ?? false);

    $remote = ($encryption === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $context = stream_context_create([
        'ssl' => [
            'verify_peer'       => !$allowSelf,
            'verify_peer_name'  => !$allowSelf,
            'allow_self_signed' => $allowSelf,
        ],
    ]);

    $errno = 0;
    $errstr = '';
    $socket = @stream_socket_client($remote, $errno, $errstr, $timeout, STREAM_CLIENT_CONNECT, $context);
    if (!$socket) {
        throw new RuntimeException("Could not connect to SMTP server {$host}:{$port} ({$errstr}).");
    }

    stream_set_timeout($socket, $timeout);
    $results = [];

    try {
        [$greetCode] = smtp_read_response($socket);
        if ($greetCode !== 220) {
            throw new RuntimeException("Unexpected SMTP greeting (code {$greetCode}).");
        }

        $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', (string)($_SERVER['SERVER_NAME'] ?? 'localhost')) ?: 'localhost';
        [, $ehloResp] = smtp_command($socket, "EHLO {$ehloHost}", [250]);

        // Upgrade connection using STARTTLS when encryption = 'tls' (port 587)
        if ($encryption === 'tls') {
            smtp_command($socket, 'STARTTLS', [220]);
            $cryptoMethod = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
            if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) {
                $cryptoMethod |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
            }
            $cryptoOk = @stream_socket_enable_crypto($socket, true, $cryptoMethod);
            if ($cryptoOk !== true) {
                throw new RuntimeException('STARTTLS encryption handshake failed. Check port/encryption in smtp-config.php.');
            }
            [, $ehloResp] = smtp_command($socket, "EHLO {$ehloHost}", [250]);
        }

        // Authenticate ONCE for all messages in this batch
        if ($username !== '' || $password !== '') {
            if (stripos($ehloResp, 'LOGIN') !== false || stripos($ehloResp, 'PLAIN') === false) {
                smtp_command($socket, 'AUTH LOGIN', [334]);
                smtp_command($socket, base64_encode($username), [334]);
                try {
                    smtp_command($socket, base64_encode($password), [235]);
                } catch (RuntimeException $e) {
                    throw new RuntimeException('SMTP authentication failed. Check username and password in smtp-config.php.');
                }
            } else {
                $authToken = base64_encode("\0{$username}\0{$password}");
                try {
                    smtp_command($socket, "AUTH PLAIN {$authToken}", [235]);
                } catch (RuntimeException $e) {
                    throw new RuntimeException('SMTP authentication failed. Check username and password in smtp-config.php.');
                }
            }
        }

        foreach ($messages as $idx => $msg) {
            $isOptional = !empty($msg['optional']);
            try {
                if ($idx > 0) {
                    smtp_command($socket, 'RSET', [250]);
                }

                $toEmails     = $msg['to_emails'];
                $ccEmails     = $msg['cc_emails'] ?? [];
                $toName       = (string)($msg['to_name'] ?? '');
                $replyToEmail = (string)($msg['reply_to_email'] ?? $fromEmail);
                $replyToName  = (string)($msg['reply_to_name'] ?? $fromName);
                $subjectLine  = (string)$msg['subject'];
                $plainContent = (string)$msg['plain'];
                $htmlContent  = (string)$msg['html'];

                smtp_command($socket, "MAIL FROM:<{$fromEmail}>", [250]);

                $allRecipients = normalize_email_list(array_merge($toEmails, $ccEmails));
                if (count($allRecipients) === 0) {
                    throw new RuntimeException('No valid recipient email configured in smtp-config.php.');
                }
                foreach ($allRecipients as $rcpt) {
                    smtp_command($socket, "RCPT TO:<{$rcpt}>", [250, 251]);
                }

                smtp_command($socket, 'DATA', [354]);

                $boundary = '=_AZ_' . bin2hex(random_bytes(12));
                $domain   = strpos($fromEmail, '@') !== false ? substr(strrchr($fromEmail, '@'), 1) : $ehloHost;
                $msgId    = '<' . bin2hex(random_bytes(10)) . '@' . $domain . '>';

                $toHeaderList = [];
                foreach ($toEmails as $tIdx => $addr) {
                    $toHeaderList[] = ($tIdx === 0 && count($toEmails) === 1)
                        ? format_address($addr, $toName)
                        : format_address($addr);
                }

                $headers = [
                    'Date: ' . gmdate('D, d M Y H:i:s +0000'),
                    'Message-ID: ' . $msgId,
                    'From: ' . format_address($fromEmail, $fromName),
                    'To: ' . implode(', ', $toHeaderList),
                ];

                if (count($ccEmails) > 0) {
                    $ccHeaderList = array_map(static fn(string $addr): string => format_address($addr), $ccEmails);
                    $headers[] = 'Cc: ' . implode(', ', $ccHeaderList);
                }

                $headers[] = 'Reply-To: ' . format_address($replyToEmail, $replyToName);
                $headers[] = 'Subject: ' . encode_mime_header($subjectLine);
                $headers[] = 'MIME-Version: 1.0';
                $headers[] = 'Content-Type: multipart/alternative; boundary="' . $boundary . '"';

                $mimeBody = implode("\r\n", [
                    "--{$boundary}",
                    'Content-Type: text/plain; charset=UTF-8',
                    'Content-Transfer-Encoding: base64',
                    '',
                    chunk_split(base64_encode($plainContent)),
                    "--{$boundary}",
                    'Content-Type: text/html; charset=UTF-8',
                    'Content-Transfer-Encoding: base64',
                    '',
                    chunk_split(base64_encode($htmlContent)),
                    "--{$boundary}--",
                ]);

                $rawMessage = implode("\r\n", $headers) . "\r\n\r\n" . $mimeBody;
                // RFC 5321 dot-stuffing
                $rawMessage = str_replace("\r\n.", "\r\n..", $rawMessage);

                $written = @fwrite($socket, $rawMessage . "\r\n.\r\n");
                if ($written === false) {
                    throw new RuntimeException('Failed transmitting email data to SMTP server.');
                }

                [$dataCode] = smtp_read_response($socket);
                if ($dataCode !== 250) {
                    throw new RuntimeException("SMTP server did not accept message data (code {$dataCode}).");
                }

                $results[$idx] = true;
            } catch (Throwable $msgErr) {
                if (!$isOptional) {
                    throw $msgErr;
                }
                $results[$idx] = false;
            }
        }

        @fwrite($socket, "QUIT\r\n");
    } finally {
        fclose($socket);
    }

    return $results;
}

try {
    $primaryRecipients = normalize_email_list($smtp['to_email'] ?? '');
    $ccRecipients      = normalize_email_list($smtp['cc_emails'] ?? []);
    $replyBackTo       = $primaryRecipients[0] ?? (string)$smtp['from_email'];

    $batch = [
        // 1. Primary notification email to your team
        [
            'to_emails'      => $primaryRecipients,
            'cc_emails'      => $ccRecipients,
            'to_name'        => (string)($smtp['to_name'] ?? 'Authzen Solutions Team'),
            'reply_to_email' => $userEmail,
            'reply_to_name'  => $userName,
            'subject'        => $subject,
            'plain'          => $plainBody,
            'html'           => $htmlBody,
            'optional'       => false,
        ],
    ];

    // 2. Schedule confirmation & configure/reschedule reply email to the requester
    if (!empty($smtp['send_auto_reply'])) {
        $scheduleLine = ($preferredDate !== '' && $preferredTime !== '')
            ? "{$dateDisplay} · {$timeDisplay}"
            : ($preferredDate !== '' ? "{$dateDisplay} · Flexible time" : 'Flexible date & time');

        $replySubject = "Your {$product['name']} Demo Schedule — Confirmation & Next Steps [{$referenceId}]";

        $rescheduleSubj = rawurlencode("Configure / Reschedule Demo [{$referenceId}] - {$product['name']}");
        $rescheduleBody = rawurlencode(
            "Hi Authzen Team,\n\n"
            . "Regarding my demo booking ({$referenceId}) for {$product['name']}:\n"
            . "Current Preferred Slot: {$scheduleLine}\n\n"
            . "I would like to confirm / update my schedule to:\n"
            . "- Preferred Date: \n"
            . "- Preferred Time: \n"
            . "- Additional Attendees / Notes: \n\n"
            . "Thanks,\n{$userName}"
        );
        $rescheduleMailto = "mailto:{$replyBackTo}?subject={$rescheduleSubj}&body={$rescheduleBody}";

        $replyText = implode("\r\n", [
            "Hi {$userName},",
            '',
            "Thank you for booking a live session for {$product['name']} ({$product['category']}) with Authzen Intelligence!",
            '',
            "YOUR DEMO SCHEDULE SUMMARY",
            "==========================================",
            "Reference ID:      {$referenceId}",
            "Topic / Software:  {$product['name']} ({$product['category']})",
            "Preferred Date:    {$dateDisplay}",
            "Preferred Time:    {$timeDisplay}",
            "Your Notes:        {$notesDisplay}",
            "==========================================",
            '',
            "CONFIGURE OR UPDATE YOUR SCHEDULE:",
            "- Our solutions team will confirm your slot and email your Google Meet / Zoom link shortly.",
            "- Need to pick a different date/time, add colleagues, or share specific topics? Simply reply directly to this email (to {$replyBackTo}) and we will adjust your schedule right away.",
            '',
            "Warm regards,",
            "Authzen Intelligence",
            "https://authzeni.in",
        ]);

        $replyHtml = '<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>' . $h($replySubject) . '</title></head>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="background:linear-gradient(135deg,#0069ff 0%,#1d4ed8 100%);padding:24px 28px;color:#ffffff;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;opacity:0.9;font-weight:600;">Authzen Intelligence · Demo Confirmation</div>
        <h1 style="margin:6px 0 0;font-size:21px;font-weight:700;line-height:1.3;">Your Demo Request Is Received!</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 28px;">
        <p style="margin:0 0 14px;font-size:15px;color:#0f172a;">Hi <strong>' . $h($userName) . '</strong>,</p>
        <p style="margin:0 0 20px;font-size:14.5px;line-height:1.6;color:#475569;">
          Thank you for booking a 1-on-1 live walkthrough for <strong>' . $h($product['name']) . '</strong>. Below is your requested schedule — our solutions team will confirm your slot and send your meeting link shortly.
        </p>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;border-collapse:separate;margin-bottom:22px;">
          <tr>
            <td style="padding:14px 18px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:13.5px;">
                <tr><td style="padding:7px 0;border-bottom:1px solid #e2e8f0;color:#64748b;width:36%;">Reference ID</td><td style="padding:7px 0;border-bottom:1px solid #e2e8f0;font-weight:700;font-family:monospace;color:#0f172a;">' . $h($referenceId) . '</td></tr>
                <tr><td style="padding:7px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Topic / Software</td><td style="padding:7px 0;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0069ff;">' . $h($product['name']) . ' <span style="color:#64748b;font-weight:500;">(' . $h($product['category']) . ')</span></td></tr>
                <tr><td style="padding:7px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Preferred Date</td><td style="padding:7px 0;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">' . $h($dateDisplay) . '</td></tr>
                <tr><td style="padding:7px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Preferred Time</td><td style="padding:7px 0;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">' . $h($timeDisplay) . '</td></tr>
                <tr><td style="padding:7px 0;color:#64748b;vertical-align:top;">Your Notes</td><td style="padding:7px 0;color:#475569;white-space:pre-line;">' . $h($notesDisplay) . '</td></tr>
              </table>
            </td>
          </tr>
        </table>

        <div style="background:#eef5ff;border:1px solid #bfdbfe;border-radius:10px;padding:16px 18px;margin-bottom:22px;">
          <div style="font-size:13.5px;font-weight:700;color:#0f172a;margin-bottom:6px;">Need to configure or reschedule your time?</div>
          <p style="margin:0 0 14px;font-size:13px;line-height:1.55;color:#475569;">
            Want to pick a different date/time, invite teammates, or share specific topics before the call? Click below or simply reply to this email.
          </p>
          <a href="' . $h($rescheduleMailto) . '" style="display:inline-block;padding:10px 20px;border-radius:999px;background:#0069ff;color:#ffffff;font-size:13.5px;font-weight:700;text-decoration:none;">Confirm or Reschedule Meeting &rarr;</a>
        </div>

        <p style="margin:0;font-size:13.5px;color:#475569;">
          Warm regards,<br>
          <strong style="color:#0f172a;">Authzen Intelligence</strong><br>
          <a href="mailto:' . $h($replyBackTo) . '" style="color:#0069ff;text-decoration:none;">' . $h($replyBackTo) . '</a>
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        Authzen Intelligence · Reply directly to this email anytime to update your schedule.
      </td>
    </tr>
  </table>
</body>
</html>';

        $batch[] = [
            'to_emails'      => [$userEmail],
            'cc_emails'      => [],
            'to_name'        => $userName,
            'reply_to_email' => $replyBackTo,
            'reply_to_name'  => (string)($smtp['to_name'] ?? 'Authzen Solutions Team'),
            'subject'        => $replySubject,
            'plain'          => $replyText,
            'html'           => $replyHtml,
            'optional'       => true,
        ];
    }

    $batchResults  = send_messages_via_custom_smtp($smtp, $batch);
    $autoReplySent = isset($batchResults[1]) && $batchResults[1] === true;

    $_SESSION['az_demo_last_submit'] = time();

    echo json_encode([
        'success'       => true,
        'referenceId'   => $referenceId,
        'autoReplySent' => $autoReplySent,
        'message'       => 'Demo request sent successfully via Custom SMTP.',
    ]);
} catch (Throwable $e) {
    http_response_code(502);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
    ]);
}
