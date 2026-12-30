// Logo hosted in the public "Spendly logo" Supabase Storage bucket —
// email clients only load images from a public URL, not local app assets.
const DEFAULT_LOGO_URL =
  'https://evwoeoshvsjpazonsfms.supabase.co/storage/v1/object/public/Spendly%20logo/spendly.png';
const LOGO_URL = Deno.env.get('EMAIL_LOGO_URL') || DEFAULT_LOGO_URL;

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${escapeHtml(currency)}`;
  }
}

// Shared HTML wrapper so scheduled emails look consistent with Spendly branding.
export function wrapEmail(bodyHtml: string) {
  return `
  <div style="background:#F5F4EF;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E8E6DF;">
      <div style="background:#0C0A09;padding:20px 28px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td style="vertical-align:middle;padding-right:10px;">
              <img src="${escapeHtml(LOGO_URL)}" alt="Spendly" width="28" height="28" style="display:block;width:28px;height:28px;border-radius:50%;background:#FFFFFF;" />
            </td>
            <td style="vertical-align:middle;">
              <span style="color:#FFFFFF;font-size:18px;font-weight:700;letter-spacing:-0.3px;">Spend<span style="color:#FF6900;">ly</span></span>
            </td>
          </tr>
        </table>
      </div>
      <div style="padding:28px;color:#1A1D26;font-size:14px;line-height:1.6;">
        ${bodyHtml}
      </div>
      <div style="padding:16px 28px;border-top:1px solid #E8E6DF;">
        <span style="color:#8A8D96;font-size:11px;">You're receiving this because you have an account with Spendly. Manage your budget anytime in the app.</span>
      </div>
    </div>
  </div>`;
}
