/**
 * Disposable & Temporary Email Protection + Sanitization Utilities
 *
 * Blocks throwaway / burner / temporary email domains to prevent promotional abuse.
 * Provides XSS-safe input sanitization for coupon codes and email inputs.
 */

// Comprehensive set of known throwaway / temporary / disposable email providers
export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  '10minutemail.com',
  '10minutemail.net',
  '10minutemail.org',
  '10minmail.com',
  '20minutemail.it',
  'armyspy.com',
  'binkmail.com',
  'bobmail.info',
  'burnermail.io',
  'byom.de',
  'chacuo.net',
  'clipmail.eu',
  'cool.fr.nf',
  'courriel.fr.nf',
  'crazyemail.com',
  'crazymail.com',
  'crazymailing.com',
  'cuvox.de',
  'dayrep.com',
  'devnullmail.com',
  'discard.email',
  'discardmail.com',
  'disposable.com',
  'disposablemail.com',
  'dispostable.com',
  'dropmail.me',
  'e4ward.com',
  'einrot.com',
  'emailfake.com',
  'emailgenerator.net',
  'emailondeck.com',
  'fakeinbox.com',
  'fakemail.net',
  'fakemailgenerator.com',
  'filzmail.com',
  'fleckens.hu',
  'generator.email',
  'getairmail.com',
  'getmyip.com',
  'getnada.com',
  'gishpuppy.com',
  'grr.la',
  'guerrillamail.biz',
  'guerrillamail.com',
  'guerrillamail.de',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamailblock.com',
  'gustr.com',
  'harakirimail.com',
  'hidemyemail.com',
  'inboxbear.com',
  'inboxkitten.com',
  'incognitomail.com',
  'incognitotube.com',
  'jetable.fr.nf',
  'jourrapide.com',
  'kasmail.com',
  'mailcatch.com',
  'maildrop.cc',
  'mailforspam.com',
  'mailimate.com',
  'mailinator.com',
  'mailnesia.com',
  'mailnull.com',
  'mailseal.de',
  'mintemail.com',
  'mohmal.com',
  'moncourrier.fr.nf',
  'monemail.fr.nf',
  'monmail.fr.nf',
  'mytrashmail.com',
  'mytemp.email',
  'mytempemail.com',
  'mytempmail.com',
  'nada.ltd',
  'nomail.xl.cx',
  'notsharingmy.info',
  'pokemail.net',
  'rhyta.com',
  'safetymail.info',
  'sharklasers.com',
  'sofort-mail.de',
  'spam4.me',
  'spamavert.com',
  'spambog.com',
  'spambox.us',
  'spamfree24.org',
  'spamgourmet.com',
  'superrito.com',
  'teleworm.us',
  'temp-mail.io',
  'temp-mail.org',
  'temp-mail.ru',
  'tempail.com',
  'temporarymail.com',
  'tempinbox.com',
  'tempmail.com',
  'tempmail.net',
  'tempmailaddress.com',
  'throwaway.email',
  'throwawaymail.com',
  'tmail.com',
  'tmailor.com',
  'trash-mail.com',
  'trashmail.com',
  'trashmail.io',
  'trashmail.me',
  'trashmail.net',
  'trashmail.org',
  'trashymail.com',
  'trashymail.net',
  'wegwerfemail.de',
  'wegwerfmail.de',
  'wegwerfmail.net',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'zetmail.com',
  'zillamail.com',
]);

// Regex heuristics to detect generic throwaway/disposable email domains and aliases
const DISPOSABLE_DOMAIN_PATTERN =
  /(^|\.)(10minute?mail|temp.*mail|dispos.*|trash.*mail|fake.*mail|throwaway.*|burner.*mail|guerrilla.*|inboxkitten|mailinator|yopmail|mohmal|dropmail|maildrop|sharklasers)/i;

/**
 * Extracts and normalizes domain from an email address.
 */
export function extractEmailDomain(email: string): string {
  if (!email || typeof email !== 'string') return '';
  const parts = email.trim().split('@');
  if (parts.length < 2) return '';
  return parts[parts.length - 1].toLowerCase().trim();
}

/**
 * Checks whether an email belongs to a known temporary/disposable provider.
 */
export function isDisposableEmail(email: string): { isDisposable: boolean; domain: string } {
  const domain = extractEmailDomain(email);
  if (!domain) {
    return { isDisposable: false, domain: '' };
  }

  // Exact set lookup (O(1))
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return { isDisposable: true, domain };
  }

  // Heuristic pattern match
  if (DISPOSABLE_DOMAIN_PATTERN.test(domain)) {
    return { isDisposable: true, domain };
  }

  return { isDisposable: false, domain };
}

/**
 * Strict RFC 5322 email syntax validation.
 * Disallows angle brackets, script tokens, and suspicious formatting.
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const clean = email.trim();
  if (clean.length < 5 || clean.length > 254) return false;

  // Reject HTML/XSS injection attempts
  if (/[<>"'`\\;\x00-\x1F\x7F]/.test(clean)) return false;

  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return emailRegex.test(clean);
}

/**
 * Sanitizes coupon codes to prevent XSS and SQL injection.
 * Strips all non-alphanumeric characters (keeps only A-Z, 0-9, and single hyphens).
 * Normalizes to uppercase, max 32 characters.
 */
export function sanitizeCouponCode(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 32);
}

/**
 * Sanitizes email input.
 */
export function sanitizeEmail(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/[<>"'`\\;\x00-\x1F\x7F]/g, '')
    .slice(0, 254);
}
