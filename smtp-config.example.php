<?php
/**
 * ============================================================================
 * AUTHZEN INTELLIGENCE — DIRECT CUSTOM SMTP CONFIGURATION TEMPLATE
 * ============================================================================
 * Copy this file to `smtp-config.php` (ideally OUTSIDE public_html at
 * `/home/<your_cpanel_user>/private/smtp-config.php`) and fill in your real
 * SMTP credentials. Set file permissions to 0600 on cPanel.
 * ============================================================================
 */

if (PHP_SAPI !== 'cli' && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('Forbidden');
}

return [
    'host'       => 'mail.altishub.in',
    'port'       => 465,                  // 465 for 'ssl', 587 for 'tls'
    'encryption' => 'ssl',                // 'ssl', 'tls', or 'none'
    'username'   => 'no-reply@altishub.in',
    'password'   => 'R|v=0w|h[Q*B',

    'from_email' => 'no-reply@altishub.in',
    'from_name'  => 'Authzen Intelligence Demo Desk',

    'to_email'   => ['niteshmehta616@gmail.com', 'info@authzeni.in'],
    'to_name'    => 'Authzen Solutions Team',
    'cc_emails'  => [],

    'allowed_origins' => [
        'https://authzeni.in',
        'https://www.authzeni.in',
        'https://altishub.in',
        'https://www.altishub.in',
    ],

    'send_auto_reply'   => true,
    'allow_self_signed' => false,
    'timeout'           => 45,
];
