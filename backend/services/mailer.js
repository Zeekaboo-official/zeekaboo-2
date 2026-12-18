// Sends emails through your SMTP server (set SMTP_* in the environment). If SMTP is not set, emails are skipped.
const config = require('../config');
const { esc } = require('../utils/helpers');

let transport = null;
function getTransport() {
  if (!config.smtp.enabled) return null;
  if (!transport) {
    const nodemailer = require('nodemailer');
    transport = nodemailer.createTransport({
      host: config.smtp.host, port: config.smtp.port, secure: config.smtp.secure,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
      connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000,
      tls: config.isProd ? undefined : { rejectUnauthorized: false },
    });
  }
  return transport;
}

async function send(to, subject, html, text) {
  const t = getTransport();
  if (!t || !to) return false;
  try {
    await t.sendMail({ from: config.smtp.from, to, subject, html, text: text || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() });
    return true;
  } catch (e) {
    console.error('Email failed:', subject, '→', to, e.message);
    return false;
  }
}

// Simple branded email layout (the storefront's quiet palette: warm white, ink, berry accent)
function layout(heading, body, storeName = 'Zeekaboo') {
  return `<div style="font-family:Helvetica,Arial,sans-serif;color:#1E1B18;max-width:560px;margin:0 auto;line-height:1.6">
  <div style="padding:22px 26px;border-bottom:1px solid #E7E1D7;font-family:Georgia,'Times New Roman',serif;font-size:24px;letter-spacing:-0.3px">${esc(storeName.toLowerCase())}<span style="color:#B23A5C">.</span></div>
  <div style="padding:24px 26px">
  <h2 style="font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:24px;color:#1E1B18;margin:0 0 14px">${esc(heading)}</h2>${body}</div>
  <p style="color:#6E675E;font-size:12px;text-align:center;border-top:1px solid #E7E1D7;padding-top:16px">${esc(storeName)} · ${esc(config.baseUrl.replace(/^https?:\/\//, ''))}</p></div>`;
}

const button = (href, label) => `<p style="margin:20px 0"><a href="${esc(href)}" style="background:#1E1B18;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:13px 22px;border-radius:8px;display:inline-block">${esc(label)}</a></p>`;

module.exports = { send, layout, button, enabled: () => config.smtp.enabled };
