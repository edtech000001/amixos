// Builds the raw RFC 5322 message Gmail's users.messages.send expects
// (base64url of the whole MIME text). Plain-text body + optional PDF.

const CRLF = '\r\n';

/** Header-injection guard: nothing user-supplied may carry a line break. */
export function hasLineBreak(s: string): boolean {
  return /[\r\n]/.test(s);
}

/** RFC 2047 encoded-word so accents (Factura nº, Señor…) survive in headers. */
function encodeHeader(s: string): string {
  return /^[\x20-\x7E]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;
}

/** Display name + address, e.g. "Champion Built LLC" <me@gmail.com>. */
function mailbox(address: string, name?: string | null): string {
  if (!name) return address;
  const safe = name.replace(/["\\]/g, '');
  return `${encodeHeader(`"${safe}"`)} <${address}>`;
}

/** Wraps base64 at 76 chars (RFC 2045). */
function b64Lines(buf: Buffer): string {
  return buf.toString('base64').replace(/.{1,76}/g, m => m + CRLF).trimEnd();
}

/** The plain body as HTML: escaped, links clickable, line breaks kept. */
export function bodyHtml(body: string): string {
  const esc = body.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const linked = esc.replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}">${u}</a>`);
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5">${linked.replace(/\r?\n/g, '<br>')}</div>`;
}

export interface MimeInput {
  from: string;
  fromName?: string | null;
  to: string[];
  cc?: string[];
  subject: string;
  body: string;
  attachment?: { filename: string; content: Buffer; contentType?: string } | null;
}

export function buildMime(m: MimeInput): string {
  const headers = [
    `From: ${mailbox(m.from, m.fromName)}`,
    `To: ${m.to.join(', ')}`,
    ...(m.cc?.length ? [`Cc: ${m.cc.join(', ')}`] : []),
    `Subject: ${encodeHeader(m.subject)}`,
    'MIME-Version: 1.0',
  ];
  // Plain text + an HTML twin: Gmail hard-wraps text/plain lines at ~76 chars
  // (a sentence broke mid-line on the client's phone); HTML reflows instead.
  const alt = `amixos_alt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
  const text = [
    `Content-Type: multipart/alternative; boundary="${alt}"`,
    '',
    `--${alt}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    b64Lines(Buffer.from(m.body, 'utf8')),
    `--${alt}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    b64Lines(Buffer.from(bodyHtml(m.body), 'utf8')),
    `--${alt}--`,
  ].join(CRLF);
  if (!m.attachment) return [...headers, text].join(CRLF);

  const boundary = `amixos_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
  const name = m.attachment.filename.replace(/["\\\r\n]/g, '');
  return [
    ...headers,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    text,
    `--${boundary}`,
    `Content-Type: ${m.attachment.contentType ?? 'application/pdf'}; name="${encodeHeader(name)}"`,
    `Content-Disposition: attachment; filename="${encodeHeader(name)}"`,
    'Content-Transfer-Encoding: base64',
    '',
    b64Lines(m.attachment.content),
    `--${boundary}--`,
    '',
  ].join(CRLF);
}

/** Gmail API wants the raw message base64url-encoded. */
export function toBase64Url(raw: string): string {
  return Buffer.from(raw, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
