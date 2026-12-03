<?php
/**
 * ============================================================================
 * DIRECT CUSTOM SMTP CONFIGURATION TEMPLATE (Safe for GitHub)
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
    'host'       => 'mail.yourdomain.com',
    'port'       => 465,                     // 465 for 'ssl', 587 for 'tls'
    'encryption' => 'ssl',                   // 'ssl', 'tls', or 'none'
    'username'   => 'noreply@yourdomain.com',
    'password'   => 'YOUR_SMTP_PASSWORD',

    'from_email' => 'noreply@yourdomain.com',
    'from_name'  => 'Your Company Name',

    // Single email or array: ['you@yourdomain.com', 'team@yourdomain.com']
    'to_email'   => 'you@yourdomain.com',
    'to_name'    => 'Your Team',
    'cc_emails'  => [],

    'allowed_origins' => [
        'https://yourdomain.com',
        'https://www.yourdomain.com',
    ],

    'send_auto_reply'   => true,
    'allow_self_signed' => false,
    'timeout'           => 45,
];
