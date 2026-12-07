import nodemailer from 'nodemailer';
import { ROBERT_WAGNER_LOGO_PNG } from './logo.js';

// Inline logo for the dark email headers (referenced as <img src="cid:rwlogo">).
const LOGO_ATTACHMENT = {
  filename: 'robert-wagner-logo.png',
  content: ROBERT_WAGNER_LOGO_PNG,
  cid: 'rwlogo',
  contentType: 'image/png',
};
const LOGO_IMG = '<img src="cid:rwlogo" alt="Robert Wagner" width="180" style="display:block;width:180px;height:auto;border:0;outline:none;margin:0 auto 16px;" />';

// ── SMTP transport (IONOS) ────────────────────────────────────────────────────
// Required env vars: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM

// Plain-text version of an HTML mail. HTML-only mails score worse with spam
// filters, so every mail gets a text/plain part (see the compile hook below).
function htmlToText(html: string): string {
  return html
    .replace(/<(style|head)[\s\S]*?<\/\1>/gi, '')
    .replace(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href, label) => {
      const text = label.replace(/<[^>]+>/g, '').trim();
      return text && text !== href ? `${text}: ${href}` : href;
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr|table)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .split('\n').map(l => l.replace(/\s+/g, ' ').trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function createTransport() {
  // .trim() guards against stray whitespace/tabs/newlines pasted into env vars
  const transport = nodemailer.createTransport({
    host: (process.env.SMTP_HOST ?? 'smtp.ionos.de').trim(),
    port: parseInt((process.env.SMTP_PORT ?? '587').trim(), 10),
    secure: false,
    auth: {
      user: process.env.SMTP_USER?.trim(),
      pass: process.env.SMTP_PASS?.trim(),
    },
  });
  transport.use('compile', (mail, done) => {
    if (!mail.data.text && typeof mail.data.html === 'string') mail.data.text = htmlToText(mail.data.html);
    if (!mail.data.replyTo) mail.data.replyTo = CONTACT_EMAIL;
    done();
  });
  return transport;
}

const FROM_DEFAULT = process.env.SMTP_FROM ?? 'Astroversity Academy <info@astroversity.academy>';
const ROBERT_EMAIL = 'adastra.lights@gmail.com';
const CONTACT_EMAIL = 'info@astroversity.academy';

// ── Types ─────────────────────────────────────────────────────────────────────

interface MailPerson { birthday: string; birthtime: string; birthplace: string; birthcountry: string }
interface MailChild extends MailPerson { name: string }

export interface BirthDataEntry {
  itemId: number;
  itemName: string;
  person1?: MailPerson;
  person2?: MailPerson;
  // Kinderhoroskop: one entry carries every child plus the family situation.
  familyStatus?: string;
  children?: MailChild[];
}

export interface OrderEmailInput {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  productName: string;
  amount: number;
  invoiceNumber: string;
  birthDataItems?: BirthDataEntry[];
  orderDate?: string;
  invoicePdfBuffer?: Buffer;  // attach generated PDF
}

// ── Helpers ───────────────────────────────────────────────────────────────────

// Customer-supplied values (name, phone, birth data, …) are HTML-escaped before
// they go into a mail template – otherwise a "customer" could inject links or
// markup into the order mails Robert receives (phishing from his own shop).
export function escapeHtml(v: string): string {
  return v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
function escapeDeep<T>(v: T): T {
  if (typeof v === 'string') return escapeHtml(v) as T;
  if (Array.isArray(v)) return v.map(escapeDeep) as T;
  if (v && typeof v === 'object' && !Buffer.isBuffer(v) && !(v instanceof Uint8Array)) {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, escapeDeep(x)])) as T;
  }
  return v;
}

function formatDate(iso: string): string {
  if (!iso) return '–';
  try {
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
  } catch { return iso; }
}

function birthDataRows(items: BirthDataEntry[]): string {
  return items.map(item => {
    const rows = (person: MailPerson, label?: string) => `
      ${label ? `<tr><td colspan="3" style="padding:6px 12px 2px;font-size:11px;color:#C9A84C;font-weight:600;text-transform:uppercase;letter-spacing:1px;">${label}</td></tr>` : ''}
      <tr>
        <td style="padding:4px 12px 4px 20px;color:#888;font-size:13px;">Geburtstag</td>
        <td colspan="2" style="padding:4px 12px;font-size:13px;">${formatDate(person.birthday)}</td>
      </tr>
      <tr>
        <td style="padding:4px 12px 4px 20px;color:#888;font-size:13px;">Geburtszeit</td>
        <td colspan="2" style="padding:4px 12px;font-size:13px;">${person.birthtime || '–'}</td>
      </tr>
      <tr>
        <td style="padding:4px 12px 4px 20px;color:#888;font-size:13px;">Geburtsort</td>
        <td colspan="2" style="padding:4px 12px;font-size:13px;">${person.birthplace}</td>
      </tr>
      <tr>
        <td style="padding:4px 12px 4px 20px;color:#888;font-size:13px;">Geburtsland</td>
        <td colspan="2" style="padding:4px 12px;font-size:13px;">${person.birthcountry}</td>
      </tr>
    `;
    const header = `
      <tr style="background:#f5f0ff;">
        <td style="padding:10px 12px;font-weight:600;font-size:14px;" colspan="3">${item.itemName}</td>
      </tr>`;
    // Kinderhoroskop: family situation + one block per child.
    if (item.children && item.children.length) {
      const fam = item.familyStatus
        ? `<tr><td style="padding:4px 12px 4px 20px;color:#888;font-size:13px;">Familiensituation</td><td colspan="2" style="padding:4px 12px;font-size:13px;">${item.familyStatus}</td></tr>`
        : '';
      const kids = item.children.map((c, i) =>
        rows(c, `${i + 1}. Kind${c.name ? ` – ${c.name}` : ''}`)).join('');
      return `${header}${fam}${kids}`;
    }
    const p1 = item.person1;
    const p2 = item.person2;
    return `
      ${header}
      ${p1 ? rows(p1, p2 ? 'Deine Daten' : undefined) : ''}
      ${p2 ? rows(p2, 'Partner / Partnerin') : ''}
    `;
  }).join('');
}

function birthDataRowsDark(items: BirthDataEntry[]): string {
  return items.map(item => {
    const rows = (person: MailPerson, label?: string) => `
      ${label ? `<tr><td colspan="2" style="padding:6px 16px 2px;font-size:11px;color:#C9A84C;font-weight:600;text-transform:uppercase;letter-spacing:1px;">${label}</td></tr>` : ''}
      <tr>
        <td style="padding:5px 16px;color:rgba(240,230,200,0.45);font-size:13px;width:40%;">Geburtstag</td>
        <td style="padding:5px 16px;color:#F0E6C8;font-size:13px;">${formatDate(person.birthday)}</td>
      </tr>
      <tr>
        <td style="padding:5px 16px;color:rgba(240,230,200,0.45);font-size:13px;">Geburtszeit</td>
        <td style="padding:5px 16px;color:#F0E6C8;font-size:13px;">${person.birthtime || '–'}</td>
      </tr>
      <tr>
        <td style="padding:5px 16px;color:rgba(240,230,200,0.45);font-size:13px;">Geburtsort</td>
        <td style="padding:5px 16px;color:#F0E6C8;font-size:13px;">${person.birthplace}</td>
      </tr>
      <tr>
        <td style="padding:5px 16px;color:rgba(240,230,200,0.45);font-size:13px;">Geburtsland</td>
        <td style="padding:5px 16px;color:#F0E6C8;font-size:13px;">${person.birthcountry}</td>
      </tr>
    `;
    const header = `<tr><td colspan="2" style="padding:10px 16px 4px;font-size:13px;color:#C9A84C;font-weight:600;">${item.itemName}</td></tr>`;
    // Kinderhoroskop: family situation + one block per child.
    if (item.children && item.children.length) {
      const fam = item.familyStatus
        ? `<tr><td style="padding:5px 16px;color:rgba(240,230,200,0.45);font-size:13px;width:40%;">Familiensituation</td><td style="padding:5px 16px;color:#F0E6C8;font-size:13px;">${item.familyStatus}</td></tr>`
        : '';
      const kids = item.children.map((c, i) =>
        rows(c, `${i + 1}. Kind${c.name ? ` – ${c.name}` : ''}`)).join('');
      return `${header}${fam}${kids}`;
    }
    const p1 = item.person1;
    const p2 = item.person2;
    return `
      ${header}
      ${p1 ? rows(p1, p2 ? 'Deine Daten' : undefined) : ''}
      ${p2 ? rows(p2, 'Partner / Partnerin') : ''}
    `;
  }).join('');
}

// ── Shared order table for Robert notification ─────────────────────────────────
function orderTableLight(input: OrderEmailInput): string {
  const { customerName, customerEmail, customerPhone, productName, amount, invoiceNumber, birthDataItems, orderDate } = input;
  const dateStr = orderDate ?? new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });

  return `
    <h3 style="font-size:16px;color:#1a1a2e;margin:0 0 12px;">Bestellübersicht</h3>
    <p style="color:#666;font-size:13px;margin:0 0 16px;">Bestellnummer ${invoiceNumber} (${dateStr})</p>

    <table style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #e5e0f5;border-radius:8px;overflow:hidden;">
      <thead>
        <tr style="background:#1B1040;color:#C9A84C;">
          <th style="padding:10px 12px;text-align:left;font-weight:600;">Produkt</th>
          <th style="padding:10px 12px;text-align:center;font-weight:600;">Anzahl</th>
          <th style="padding:10px 12px;text-align:right;font-weight:600;">Preis</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="padding:10px 12px;vertical-align:top;">
            <div style="font-weight:600;margin-bottom:8px;">${productName}</div>
            ${birthDataItems && birthDataItems.length > 0 ? `
              <table style="width:100%;border-collapse:collapse;">
                ${birthDataRows(birthDataItems)}
              </table>
            ` : ''}
          </td>
          <td style="padding:10px 12px;text-align:center;vertical-align:top;">×1</td>
          <td style="padding:10px 12px;text-align:right;vertical-align:top;white-space:nowrap;">${amount.toFixed(2).replace('.', ',')} €</td>
        </tr>
        <tr style="border-top:2px solid #C9A84C;background:#faf8ff;">
          <td colspan="2" style="padding:10px 12px;font-weight:bold;">Gesamt</td>
          <td style="padding:10px 12px;text-align:right;font-weight:bold;font-size:16px;color:#C9A84C;">${amount.toFixed(2).replace('.', ',')} €</td>
        </tr>
      </tbody>
    </table>

    <div style="margin-top:16px;padding:12px 16px;background:#f5f0ff;border-radius:8px;border:1px solid #e5e0f5;">
      <p style="margin:0 0 4px;font-size:13px;color:#666;">Kunde</p>
      <p style="margin:0;font-size:14px;font-weight:600;">${customerName || customerEmail}</p>
      <p style="margin:0;font-size:13px;color:#666;">${customerEmail}</p>
      ${customerPhone ? `<p style="margin:0;font-size:13px;color:#666;">Tel.: ${customerPhone}</p>` : ''}
    </div>
  `;
}

// ── 1. Notify Robert about a new paid order ───────────────────────────────────
export async function sendInvoiceConfirmationEmail(rawInput: OrderEmailInput) {
  const input = escapeDeep(rawInput);
  const { customerName, customerEmail, productName, amount, invoiceNumber } = input;

  const transport = createTransport();
  await transport.sendMail({
    from: FROM_DEFAULT,
    to: `${CONTACT_EMAIL}, ${ROBERT_EMAIL}`,
    subject: `Neue Bestellung: ${rawInput.productName}`,
    attachments: [LOGO_ATTACHMENT],
    html: `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#1a1a2e;">
        <div style="background:#1B1040;padding:24px 32px;border-radius:8px 8px 0 0;text-align:center;">
          ${LOGO_IMG}
          <p style="color:#C9A84C;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin:0 0 4px;">Astroversity Academy</p>
          <h1 style="color:#F0E6C8;font-size:20px;font-weight:400;margin:0;">Neue Bestellung: Nr. ${invoiceNumber}</h1>
        </div>
        <div style="background:#f9f7ff;padding:24px 32px;border-radius:0 0 8px 8px;border:1px solid #e5e0f5;border-top:none;">
          <p style="margin:0 0 20px;font-size:14px;">
            Du hast eine neue Bestellung von <strong>${customerName || customerEmail}</strong> erhalten:
          </p>

          ${orderTableLight(input)}

          <div style="margin-top:24px;padding:16px;background:#fff;border:1px solid #e5e0f5;border-radius:8px;">
            <p style="margin:0 0 8px;font-size:13px;color:#888;">
              Die Rechnung wurde automatisch erstellt und an den Kunden gesendet.<br>
              Alle Bestellungen findest du im
              <a href="https://astroversity.academy/robertlogin" style="color:#7B5FD4;">Admin-Dashboard</a>.
            </p>
          </div>
          <p style="margin-top:20px;font-size:15px;font-weight:600;color:#1B1040;">Herzlichen Glückwunsch zum Verkauf! ✨</p>
        </div>
      </div>
    `,
  });
}

// ── Cosmic-wheel jackpot: notify Robert that a 20-min call was won ────────────
export async function sendCallJackpotNotification(rawInput: {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  productName: string;
  code: string;
  orderDate?: string;
}) {
  const input = escapeDeep(rawInput);
  const { customerName, customerEmail, customerPhone, productName, code, orderDate } = input;
  const transport = createTransport();
  await transport.sendMail({
    from: FROM_DEFAULT,
    to: `${CONTACT_EMAIL}, ${ROBERT_EMAIL}`,
    subject: `🌙 Kosmisches Rad – 20-Min-Call gewonnen (${rawInput.customerName || rawInput.customerEmail})`,
    attachments: [LOGO_ATTACHMENT],
    html: `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#1a1a2e;">
        <div style="background:#1B1040;padding:24px 32px;border-radius:8px 8px 0 0;text-align:center;">
          ${LOGO_IMG}
          <p style="color:#C9A84C;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin:0 0 4px;">Kosmisches Rad · Jackpot</p>
          <h1 style="color:#F0E6C8;font-size:20px;font-weight:400;margin:0;">Ein Kunde hat den 20-Minuten-Call gewonnen ★</h1>
        </div>
        <div style="background:#f9f7ff;padding:24px 32px;border-radius:0 0 8px 8px;border:1px solid #e5e0f5;border-top:none;">
          <p style="margin:0 0 20px;font-size:14px;">
            Beim Kauf hat <strong>${customerName || customerEmail}</strong> am kosmischen Rad den Jackpot gedreht.
            Bitte melde dich für die Terminabsprache des 20-Minuten-Calls.
          </p>
          <div style="padding:16px;background:#fff;border:1px solid #e5e0f5;border-radius:8px;font-size:14px;line-height:1.7;">
            <div><strong>E-Mail:</strong> <a href="mailto:${customerEmail}" style="color:#7B5FD4;">${customerEmail}</a></div>
            ${customerPhone ? `<div><strong>Telefon:</strong> <a href="tel:${customerPhone}" style="color:#7B5FD4;">${customerPhone}</a></div>` : ''}
            <div><strong>Bestellung:</strong> ${productName}</div>
            ${orderDate ? `<div><strong>Datum:</strong> ${orderDate}</div>` : ''}
            <div><strong>Bonus-Code:</strong> ${code}</div>
          </div>
        </div>
      </div>
    `,
  });
}

// ── 2. Send order confirmation to customer (with PDF invoice attached) ────────
export async function sendOrderConfirmationToCustomer(rawInput: OrderEmailInput) {
  const input = escapeDeep(rawInput);
  const { productName, amount, invoiceNumber, birthDataItems, orderDate } = input;
  const { customerEmail, invoicePdfBuffer } = rawInput;
  const dateStr = orderDate ?? new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });

  const transport = createTransport();
  await transport.sendMail({
    from: FROM_DEFAULT,
    to: customerEmail,
    subject: `Deine Bestellbestätigung – Nr. ${rawInput.invoiceNumber}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;background:#1B1040;border-radius:12px;overflow:hidden;color:#F0E6C8;">

        <!-- Header -->
        <div style="padding:32px 40px 24px;text-align:center;border-bottom:1px solid rgba(255,255,255,0.06);">
          ${LOGO_IMG}
          <p style="color:#C9A84C;font-size:11px;letter-spacing:3px;text-transform:uppercase;margin:0 0 12px;">Astroversity Academy · Bestellbestätigung</p>
          <h1 style="color:#F0E6C8;font-size:22px;font-weight:400;margin:0 0 8px;">Vielen Dank für deine Bestellung!</h1>
          <p style="color:rgba(240,230,200,0.45);font-size:13px;margin:0;">
            Deine Zahlung ist erfolgreich eingegangen. Hier ist eine Zusammenfassung.
          </p>
        </div>

        <!-- Order meta -->
        <div style="padding:20px 40px 0;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <tr>
              <td style="padding:6px 0;color:rgba(240,230,200,0.45);">Bestellnummer</td>
              <td style="padding:6px 0;text-align:right;font-weight:600;">${invoiceNumber}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:rgba(240,230,200,0.45);">Datum</td>
              <td style="padding:6px 0;text-align:right;">${dateStr}</td>
            </tr>
          </table>
        </div>

        <!-- Product + birth data -->
        <div style="padding:16px 40px;">
          <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;overflow:hidden;">
            <div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:14px;font-weight:600;">${productName}</span>
              <span style="color:#C9A84C;font-weight:700;font-size:15px;">${amount.toFixed(2).replace('.', ',')} €</span>
            </div>
            ${birthDataItems && birthDataItems.length > 0 ? `
              <table style="width:100%;border-collapse:collapse;">
                ${birthDataRowsDark(birthDataItems)}
              </table>
            ` : ''}
          </div>
        </div>

        <!-- Total -->
        <div style="padding:0 40px 20px;">
          <div style="background:rgba(201,168,76,0.08);border:1px solid rgba(201,168,76,0.2);border-radius:10px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:14px;font-weight:600;">Gesamt</span>
            <span style="color:#C9A84C;font-weight:700;font-size:20px;">${amount.toFixed(2).replace('.', ',')} €</span>
          </div>
        </div>

        <!-- Message -->
        <div style="padding:0 40px 28px;text-align:center;">
          <p style="color:rgba(240,230,200,0.5);font-size:13px;line-height:1.6;margin:0 0 24px;">
            ${invoicePdfBuffer
              ? 'Deine Rechnung findest du als PDF-Anhang in dieser E-Mail.'
              : 'Deine Rechnung erhältst du in Kürze als separate E-Mail.'}<br>
            Bei Fragen erreichst du uns unter
            <a href="mailto:${CONTACT_EMAIL}" style="color:#C9A84C;">${CONTACT_EMAIL}</a>.
          </p>
          <a href="https://astroversity.academy" style="display:inline-block;background:#C9A84C;color:#1B1040;padding:13px 32px;border-radius:10px;font-weight:600;font-size:14px;text-decoration:none;">
            Zur Website →
          </a>
        </div>

        <!-- Footer -->
        <div style="padding:16px 40px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
          <p style="color:rgba(240,230,200,0.15);font-size:11px;margin:0;">
            Robert Wagner Astrologie · astroversity.academy · Steuernummer: 220 297 29615
          </p>
        </div>

      </div>
    `,
    attachments: [
      LOGO_ATTACHMENT,
      ...(invoicePdfBuffer ? [{
        filename: `Rechnung-${invoiceNumber}.pdf`,
        content: invoicePdfBuffer,
        contentType: 'application/pdf',
      }] : []),
    ],
  });
}

// ── System watchdog alert (to the operators, not customers) ───────────────────
export async function sendSystemAlert(subject: string, failedChecks: string[]) {
  const transport = createTransport();
  const when = new Date().toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  const labels: Record<string, string> = {
    database: 'Datenbank (Supabase) nicht erreichbar',
    env_supabase: 'Supabase-Konfiguration fehlt',
    env_mollie: 'Zahlungs-Konfiguration (Mollie) fehlt',
    env_smtp: 'E-Mail-Konfiguration (SMTP) fehlt',
  };
  const items = failedChecks.map(c => `<li>${labels[c] ?? c}</li>`).join('');
  await transport.sendMail({
    from: FROM_DEFAULT,
    to: `${CONTACT_EMAIL}, ${ROBERT_EMAIL}`,
    subject,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1a1a2e;">
        <div style="background:#1B1040;padding:20px 28px;border-radius:8px 8px 0 0;">
          <h1 style="color:#F0E6C8;font-size:18px;font-weight:400;margin:0;">⚠️ System-Warnung · astroversity.academy</h1>
        </div>
        <div style="background:#f9f7ff;padding:20px 28px;border-radius:0 0 8px 8px;border:1px solid #e5e0f5;border-top:none;">
          <p style="margin:0 0 12px;font-size:14px;">Der automatische Wächter hat am <strong>${when}</strong> ein Problem festgestellt:</p>
          <ul style="margin:0 0 16px;padding-left:20px;color:#b00020;font-size:14px;">${items}</ul>
          <p style="margin:0;font-size:13px;color:#555;">Live-Status: <a href="https://astroversity.academy/api/health" style="color:#7B5FD4;">astroversity.academy/api/health</a></p>
        </div>
      </div>`,
  });
}

// ── 3. Newsletter welcome email ───────────────────────────────────────────────
export async function sendNewsletterWelcome(email: string) {
  const transport = createTransport();
  await transport.sendMail({
    from: `Robert Wagner · Astroversity Academy <${process.env.SMTP_USER ?? 'info@astroversity.academy'}>`,
    to: email,
    subject: 'Willkommen im kosmischen Newsletter ✨',
    attachments: [LOGO_ATTACHMENT],
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#1B1040;border-radius:12px;overflow:hidden;">
        <div style="padding:40px 40px 24px;text-align:center;">
          ${LOGO_IMG}
          <p style="color:#C9A84C;font-size:11px;letter-spacing:3px;text-transform:uppercase;margin:0 0 16px;">Astroversity Academy · Newsletter</p>
          <h1 style="color:#F0E6C8;font-size:26px;font-weight:400;margin:0 0 12px;line-height:1.3;">Die Sterne haben deine Adresse.</h1>
          <p style="color:rgba(240,230,200,0.5);font-size:14px;line-height:1.6;margin:0 0 32px;">
            Du bist jetzt Teil unseres kosmischen Kreises. Ab sofort erhältst du Mondphasen-Updates, astrologische Impulse und exklusive Einblicke direkt in dein Postfach.
          </p>
          <a href="https://astroversity.academy" style="display:inline-block;background:#C9A84C;color:#1B1040;padding:14px 32px;border-radius:10px;font-weight:600;font-size:14px;text-decoration:none;">
            Zur Website →
          </a>
        </div>
        <div style="padding:20px 40px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
          <p style="color:rgba(240,230,200,0.15);font-size:11px;margin:0;">
            Robert Wagner Astrologie · ${CONTACT_EMAIL}
          </p>
        </div>
      </div>
    `,
  });
}

// ── 4. Account e-mails for Supabase Auth (Send Email Hook) ────────────────────
// Confirmation / password reset / login links for customer accounts. Supabase
// hands them to /api/auth-email so they go out via the same IONOS account as
// all other mails.
export async function sendAuthEmail(input: {
  to: string;
  subject: string;
  title: string;
  body: string;
  button?: { label: string; url: string };
  code?: string;
  note: string;
}) {
  const { to, subject, title, body, button, code, note } = input;
  const transport = createTransport();
  await transport.sendMail({
    from: FROM_DEFAULT,
    to,
    subject,
    attachments: [LOGO_ATTACHMENT],
    html: `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#1a1a2e;">
        <div style="background:#1B1040;padding:24px 32px;border-radius:8px 8px 0 0;text-align:center;">
          ${LOGO_IMG}
          <p style="color:#C9A84C;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin:0 0 4px;">Astroversity Academy · Konto</p>
          <h1 style="color:#F0E6C8;font-size:20px;font-weight:400;margin:0;">${title}</h1>
        </div>
        <div style="background:#f9f7ff;padding:24px 32px;border-radius:0 0 8px 8px;border:1px solid #e5e0f5;border-top:none;">
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;">${body}</p>
          ${button ? `
          <p style="text-align:center;margin:0 0 24px;">
            <a href="${button.url}" style="display:inline-block;background:#C9A84C;color:#1B1040;font-weight:bold;font-size:14px;text-decoration:none;padding:12px 28px;border-radius:8px;">${button.label}</a>
          </p>` : ''}
          ${code ? `
          <p style="text-align:center;margin:0 0 24px;font-size:28px;letter-spacing:6px;font-weight:bold;color:#1B1040;">${code}</p>` : ''}
          <p style="margin:0 0 8px;font-size:12px;color:#666;line-height:1.6;">${note}</p>
          ${button ? `
          <p style="margin:0;font-size:12px;color:#666;line-height:1.6;">Funktioniert der Button nicht? Kopiere diesen Link in deinen Browser:<br /><a href="${button.url}" style="color:#7B5FD4;word-break:break-all;">${button.url}</a></p>` : ''}
        </div>
        <p style="text-align:center;font-size:11px;color:#999;margin:16px 0 0;">Astroversity Academy · Robert Wagner · <a href="https://astroversity.academy" style="color:#999;">astroversity.academy</a></p>
      </div>
    `,
  });
}
