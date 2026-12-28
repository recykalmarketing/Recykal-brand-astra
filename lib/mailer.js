// Email for Brand Astra. With SMTP_USER and SMTP_PASS set (for example marketing@recykal.com and a Google app
// password) mail goes out through Gmail; without them it's only logged, and the app's notification bell still works.
const plain = (e) => e.code === "EAUTH" ? "Google refused the sign-in. Check SMTP_USER, and use a Google app password for SMTP_PASS, not the normal password."
  : ["ETIMEDOUT", "ECONNECTION", "ESOCKET", "ECONNREFUSED", "ENETUNREACH", "EDNS"].includes(e.code) ? "The server can't reach the email service. Some hosting plans block email (Render's free plan does), so ask the host or move to a paid plan."
  : "The email wasn't sent: " + e.message;
function createMailer() {
  const user = process.env.SMTP_USER, pass = process.env.SMTP_PASS;
  let transport = null;
  if (user && pass) {
    const nodemailer = require("nodemailer");
    transport = nodemailer.createTransport({ host: process.env.SMTP_HOST || "smtp.gmail.com", port: Number(process.env.SMTP_PORT || 465), secure: true, auth: { user, pass }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000 });
  }
  return {
    enabled: !!transport,
    from: user || "",
    lastError: "",
    /** Sends one email and waits for the answer, so a wrong setting shows up in plain words. */
    async test(to, name, url) {
      if (!transport) throw new Error("Email is off. Add SMTP_USER and SMTP_PASS to the site's environment variables first.");
      try {
        await transport.sendMail({ from: `"${name}" <${user}>`, to, subject: `[${name}] Test email`, html: `<div style="font-family:Poppins,Arial,sans-serif;font-size:14px;color:#0B0F17"><p>Email from ${name} is working.</p><p><a href="${url}">Open ${name}</a></p></div>` });
        this.lastError = "";
      } catch (e) { this.lastError = plain(e); throw new Error(this.lastError); }
    },
    /** Same shape as Apps Script's MailApp.sendEmail. Sent in the background; a failure is logged, never shown to the user. */
    send(o) {
      if (!o || !o.to) return;
      if (!transport) { console.log(`[mail not configured] to ${o.to}: ${o.subject}`); return; }
      transport.sendMail({ from: `"${o.name || "Brand Astra"}" <${user}>`, to: o.to, subject: o.subject, html: o.htmlBody || o.body || "" })
        .then(() => { this.lastError = ""; }, (e) => { this.lastError = plain(e); console.warn("Email failed:", o.subject, e.message); });
    },
  };
}

module.exports = { createMailer };
