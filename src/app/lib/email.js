import Mailgun from "mailgun.js";
import FormData from "form-data";

// ── Create Mailgun client ─────────────────────────────────

function createClient() {
  const mailgun = new Mailgun(FormData);
  return mailgun.client({
    username: "api",
    key: process.env.MAILGUN_API_KEY,
    url: process.env.MAILGUN_URL || "https://api.mailgun.net",
  });
}

// ── Replace {{fieldName}} variables in a string ───────────

export function replaceVariables(template, data) {
  if (!template) return "";

  let result = template;

  // Replace {{*}} with full HTML table of all fields
  if (result.includes("{{*}}")) {
    const tableRows = Object.entries(data)
      .map(
        ([key, value]) => `
        <tr>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:600;background:#f9fafb;">${key}</td>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;">${value ?? ""}</td>
        </tr>`,
      )
      .join("");

    const table = `
      <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:14px;">
        ${tableRows}
      </table>`;

    result = result.replace(/\{\{\*\}\}/g, table);
  }

  // Replace individual {{fieldName}} variables
  Object.entries(data).forEach(([key, value]) => {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value ?? "");
  });

  return result;
}

// ── Send a single email ───────────────────────────────────

export async function sendEmail({ to, cc, bcc, replyTo, from, subject, html }) {
  const mg = createClient();

  const messageData = {
    from:
      from ||
      process.env.MAIL_FROM ||
      `postmaster@${process.env.MAILGUN_DOMAIN}`,
    to,
    subject,
    html,
  };
  if (cc) messageData.cc = cc;
  if (bcc) messageData.bcc = bcc;
  if (replyTo) messageData["h:Reply-To"] = replyTo;

  console.log("[email] Sending to:", to);
  console.log("[email] From:", messageData.from);
  console.log("[email] Domain:", process.env.MAILGUN_DOMAIN);
  console.log("[email] API Key exists:", !!process.env.MAILGUN_API_KEY);

  await mg.messages.create(process.env.MAILGUN_DOMAIN, messageData);
}
// ── Process all email configs for a form submission ───────

export async function sendFormEmails(emailConfigs, submissionData) {
  if (!emailConfigs?.length) return;

  const errors = [];

  for (const emailConfig of emailConfigs) {
    try {
      const subject = replaceVariables(emailConfig.subject, submissionData);
      const html = replaceVariables(emailConfig.message, submissionData);

      // Convert plain text to basic HTML if needed
      const htmlBody = html.includes("<") ? html : html.replace(/\n/g, "<br/>");

      await sendEmail({
        to: replaceVariables(emailConfig.emailTo, submissionData).trim(),
        cc: replaceVariables(emailConfig.cc, submissionData).trim(),
        bcc: replaceVariables(emailConfig.bcc, submissionData).trim(),
        replyTo: replaceVariables(emailConfig.replyTo, submissionData).trim(),
        from: replaceVariables(emailConfig.emailFrom, submissionData).trim(),
        subject,
        html: htmlBody,
      });
    } catch (err) {
      console.error(`[email] Failed to send email config:`, err);
      errors.push(err.message);
    }
  }

  return errors;
}
