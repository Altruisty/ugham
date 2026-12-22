/**
 * UGHAM — Clean White Email Templates (Email-Safe Table Layout + Inline CID Assets)
 * - Pure white background (#FFFFFF) with no pink outer tint and no heavy outer box border
 * - Same premium visual language for both OTP Verification & Account Credentials emails
 */

export function buildUghamOtpEmailHtml(params: {
  otp: string;
  expiryMinutes?: number;
  useCid?: boolean;
}): string {
  const digits = String(params.otp || "")
    .replace(/\D/g, "")
    .padStart(6, "0")
    .slice(0, 6)
    .split("");
  const expiryMinutes = params.expiryMinutes ?? 10;
  const useCid = params.useCid !== false;

  const logoSrc = useCid ? "cid:ugham-otp-logo" : "https://ugham.com/assets/img/otp-logo.png";
  const envelopeSrc = useCid ? "cid:ugham-otp-envelope" : "https://ugham.com/assets/img/otp-envelope.png";
  const clockSrc = useCid ? "cid:ugham-otp-clock" : "https://ugham.com/assets/img/otp-clock.png";
  const waveSrc = useCid ? "cid:ugham-otp-wave" : "https://ugham.com/assets/img/otp-wave-bottom.jpg";

  const otpCellsHtml = digits
    .map(
      (d) => `
      <td class="otp-cell" width="16.66%" align="center" valign="middle" style="padding: 0 4px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; border: 2px solid #E5CCFF; border-radius: 14px;">
          <tr>
            <td class="otp-digit" align="center" valign="middle" height="70" style="height: 70px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 40px; font-weight: 700; color: #350080; line-height: 1; text-align: center;">
              ${d}
            </td>
          </tr>
        </table>
      </td>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify Your Email — UGHAM</title>
  <style type="text/css">
    @media only screen and (max-width: 480px) {
      .email-outer { padding: 8px 4px !important; }
      .email-logo { width: 148px !important; }
      .email-env { width: 220px !important; }
      .email-title { font-size: 30px !important; }
      .email-sub { font-size: 14.5px !important; }
      .otp-wrap { padding: 10px 6px !important; }
      .otp-cell { padding: 0 2px !important; }
      .otp-digit { height: 52px !important; font-size: 26px !important; }
      .expiry-text { font-size: 13.5px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FFFFFF; -webkit-text-size-adjust: 100%;">
  <table role="presentation" class="email-outer" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; padding: 30px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border: 1px solid rgba(124, 58, 237, 0.14); border-radius: 26px; box-shadow: -10px -10px 28px rgba(98, 0, 234, 0.08), 10px -10px 28px rgba(192, 0, 216, 0.09), 0 22px 48px -10px rgba(124, 58, 237, 0.22); overflow: hidden;">
          <!-- 1. UGHAM Original Logo -->
          <tr>
            <td align="center" style="padding: 20px 24px 6px;">
              <img class="email-logo" src="${logoSrc}" alt="UGHAM — Where Evolution Starts" width="175" style="display: block; width: 175px; max-width: 100%; height: auto; border: 0; margin: 0 auto;" />
            </td>
          </tr>

          <!-- 2. Exact 3D Envelope & Purple Security Lock Illustration -->
          <tr>
            <td align="center" style="padding: 4px 20px 4px;">
              <img class="email-env" src="${envelopeSrc}" alt="Secure Email Verification" width="260" style="display: block; width: 260px; max-width: 100%; height: auto; border: 0; margin: 0 auto;" />
            </td>
          </tr>

          <!-- 3. Heading -->
          <tr>
            <td align="center" style="padding: 6px 24px 0;">
              <h1 class="email-title" style="margin: 0; font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 40px; font-weight: 700; line-height: 1.15; color: #17152D;">
                Verify Your <span style="color: #7C3AED;">Email</span>
              </h1>
              <div style="width: 56px; height: 4px; border-radius: 99px; background-color: #A020F0; margin: 10px auto 0; font-size: 0; line-height: 0;">&nbsp;</div>
            </td>
          </tr>

          <!-- 4. Supporting Text -->
          <tr>
            <td align="center" style="padding: 16px 32px 22px;">
              <p class="email-sub" style="margin: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 16.5px; font-weight: 400; line-height: 1.55; color: #514D6B;">
                Use the one-time password (OTP) below to<br />complete your verification.
              </p>
            </td>
          </tr>

          <!-- 5. Equal-Width 6-Digit Dynamic OTP Container -->
          <tr>
            <td align="center" style="padding: 0 16px 24px;">
              <table role="presentation" class="otp-wrap" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 470px; table-layout: fixed; background-color: #FAF8FF; border: 1.5px solid #E5CCFF; border-radius: 18px; padding: 14px 10px;">
                <tr>
                  ${otpCellsHtml}
                </tr>
              </table>
            </td>
          </tr>

          <!-- 6. Expiry Pill with Fast Crisp Purple Clock Icon -->
          <tr>
            <td align="center" style="padding: 0 20px 18px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" valign="middle" style="padding-right: 7px;">
                    <img src="${clockSrc}" alt="" width="19" height="19" style="display: block; width: 19px; height: 19px; border: 0;" />
                  </td>
                  <td class="expiry-text" align="center" valign="middle" style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 15.5px; font-weight: 500; color: #514D6B;">
                    This code is valid for
                  </td>
                  <td align="center" valign="middle" style="padding-left: 7px;">
                    <span class="expiry-text" style="display: inline-block; background-color: #F5EDFF; border: 1px solid #E5CCFF; color: #350080; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 15px; font-weight: 700; padding: 4px 12px; border-radius: 99px;">
                      ${expiryMinutes} minutes.
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 7. Bottom Silky Translucent Lavender Wave -->
          <tr>
            <td style="padding: 0; line-height: 0; font-size: 0;">
              <img src="${waveSrc}" alt="" width="580" style="display: block; width: 100%; height: auto; border: 0;" />
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * UGHAM — Account Credentials Sharing Email (Matches the exact clean OTP template design)
 */
export function buildUghamCredentialsEmailHtml(params: {
  name: string;
  email: string;
  password: string;
  loginUrl?: string;
  useCid?: boolean;
}): string {
  const useCid = params.useCid !== false;
  const loginUrl = params.loginUrl || "https://ugham.com/login";
  const logoSrc = useCid ? "cid:ugham-otp-logo" : "https://ugham.com/assets/img/otp-logo.png";
  const envelopeSrc = useCid ? "cid:ugham-otp-envelope" : "https://ugham.com/assets/img/otp-envelope.png";
  const waveSrc = useCid ? "cid:ugham-otp-wave" : "https://ugham.com/assets/img/otp-wave-bottom.jpg";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Account Credentials — UGHAM</title>
  <style type="text/css">
    @media only screen and (max-width: 480px) {
      .email-outer { padding: 8px 4px !important; }
      .email-logo { width: 148px !important; }
      .email-env { width: 210px !important; }
      .email-title { font-size: 28px !important; }
      .email-sub { font-size: 14.5px !important; }
      .cred-box { padding: 14px 14px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FFFFFF; -webkit-text-size-adjust: 100%;">
  <table role="presentation" class="email-outer" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; padding: 30px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border: 1px solid rgba(124, 58, 237, 0.14); border-radius: 26px; box-shadow: -10px -10px 28px rgba(98, 0, 234, 0.08), 10px -10px 28px rgba(192, 0, 216, 0.09), 0 22px 48px -10px rgba(124, 58, 237, 0.22); overflow: hidden;">
          <!-- 1. UGHAM Original Logo -->
          <tr>
            <td align="center" style="padding: 20px 24px 6px;">
              <img class="email-logo" src="${logoSrc}" alt="UGHAM — Where Evolution Starts" width="175" style="display: block; width: 175px; max-width: 100%; height: auto; border: 0; margin: 0 auto;" />
            </td>
          </tr>

          <!-- 2. Exact 3D Envelope & Purple Security Lock Illustration -->
          <tr>
            <td align="center" style="padding: 4px 20px 4px;">
              <img class="email-env" src="${envelopeSrc}" alt="Account Verified" width="245" style="display: block; width: 245px; max-width: 100%; height: auto; border: 0; margin: 0 auto;" />
            </td>
          </tr>

          <!-- 3. Heading -->
          <tr>
            <td align="center" style="padding: 6px 24px 0;">
              <h1 class="email-title" style="margin: 0; font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 36px; font-weight: 700; line-height: 1.18; color: #17152D;">
                Account <span style="color: #7C3AED;">Credentials</span>
              </h1>
              <div style="width: 56px; height: 4px; border-radius: 99px; background-color: #A020F0; margin: 10px auto 0; font-size: 0; line-height: 0;">&nbsp;</div>
            </td>
          </tr>

          <!-- 4. Supporting Text -->
          <tr>
            <td align="center" style="padding: 16px 30px 20px;">
              <p class="email-sub" style="margin: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 16px; font-weight: 400; line-height: 1.55; color: #514D6B;">
                Hi <strong style="color: #17152D;">${params.name}</strong>, your email is verified and your UGHAM student account is ready. Use these credentials to sign in:
              </p>
            </td>
          </tr>

          <!-- 5. Clean Credentials Card -->
          <tr>
            <td align="center" style="padding: 0 22px 22px;">
              <table role="presentation" class="cred-box" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 460px; background-color: #FAF8FF; border: 1.5px solid #E5CCFF; border-radius: 18px; padding: 20px 22px;">
                <tr>
                  <td style="padding-bottom: 12px; border-bottom: 1px solid #EAD9FF;">
                    <div style="font-family: 'Inter', Arial, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #7C3AED; margin-bottom: 4px;">
                      Username / Email
                    </div>
                    <div style="font-family: 'Inter', Arial, sans-serif; font-size: 16px; font-weight: 700; color: #17152D; word-break: break-all;">
                      ${params.email}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top: 12px;">
                    <div style="font-family: 'Inter', Arial, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #7C3AED; margin-bottom: 4px;">
                      Password
                    </div>
                    <div style="font-family: 'Inter', monospace; font-size: 20px; font-weight: 700; color: #350080; letter-spacing: 0.04em;">
                      ${params.password}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 6. Direct Sign In Button -->
          <tr>
            <td align="center" style="padding: 0 24px 20px;">
              <a href="${loginUrl}" style="display: inline-block; background-color: #7C3AED; color: #FFFFFF; font-family: 'Poppins', Arial, sans-serif; font-size: 15px; font-weight: 700; text-decoration: none; padding: 13px 32px; border-radius: 12px;">
                Open Student Portal →
              </a>
            </td>
          </tr>

          <!-- 7. Bottom Silky Translucent Lavender Wave -->
          <tr>
            <td style="padding: 0; line-height: 0; font-size: 0;">
              <img src="${waveSrc}" alt="" width="580" style="display: block; width: 100%; height: auto; border: 0;" />
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
