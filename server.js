require('dotenv').config();

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nodemailer = require('nodemailer');

const root = __dirname;
const brandRoot = path.join(root, 'branding');
const maxBodyBytes = 12 * 1024;
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};
const serviceNames = {
  'Airport Transfers': 'Airport Transfers',
  'Daily Shuttle Services': 'Daily Shuttle Services',
  'Long Distance Travel': 'Long Distance Travel',
  'Parcel Delivery': 'Parcel Delivery',
  'Door-to-Door Service': 'Door-to-Door Service',
};

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function mailTransport() {
  if (requiredEnv('EMAIL_ADAPTER') !== 'smtp') throw new Error('EMAIL_ADAPTER must be smtp');
  const smtpPort = Number(requiredEnv('SMTP_PORT'));
  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
    throw new Error('SMTP_PORT must be a valid port number');
  }
  return nodemailer.createTransport({
    host: requiredEnv('SMTP_HOST'),
    port: smtpPort,
    secure: smtpPort === 465,
    requireTLS: smtpPort === 587,
    auth: {
      user: requiredEnv('SMTP_USERNAME'),
      pass: requiredEnv('SMTP_PASSWORD'),
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });
}

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(value));
}

async function readJson(req) {
  const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') {
    throw new RequestError(415, 'Please submit the form again.');
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBodyBytes) throw new RequestError(413, 'Your message is too long.');
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'Please check the form and try again.');
  }
}

function clean(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function emailHtml({ name, phone, email, service, pickup, destination, date, details }) {
  const rows = [
    ['Name', name],
    ['Phone', phone],
    ['Email', email || 'Not provided'],
    ['Service', service],
    ['Pickup', pickup],
    ['Destination', destination],
    ['Travel date', date],
    ['Passengers / parcel details', details || 'Not provided'],
  ];

  const tableRows = rows.map(([label, value]) => `
    <tr>
      <th align="left" valign="top" style="padding:12px 14px;border-bottom:1px solid #eee9dc;color:#706b5e;font-size:12px;font-weight:600;width:120px">${escapeHtml(label)}</th>
      <td valign="top" style="padding:12px 14px;border-bottom:1px solid #eee9dc;color:#201f1a;font-size:14px;line-height:1.6;white-space:pre-wrap">${escapeHtml(value)}</td>
    </tr>`).join('');

  return `<!doctype html>
<html><body style="margin:0;padding:28px 12px;background:#f5f4ef;font-family:Arial,Helvetica,sans-serif;color:#201f1a">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e8e3d7;border-radius:10px;overflow:hidden">
    <tr><td style="padding:24px 28px;background:#171715;color:#fff;border-bottom:4px solid #c9a227">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#e2b93b">The Don Transportation Services</div>
      <h1 style="margin:10px 0 0;font-size:22px;line-height:1.3">New website enquiry</h1>
    </td></tr>
    <tr><td style="padding:20px 28px 8px;color:#66645e;font-size:14px;line-height:1.6">A customer has sent an enquiry through the website contact form.</td></tr>
    <tr><td style="padding:8px 16px 20px">
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse">${tableRows}</table>
    </td></tr>
    <tr><td style="padding:16px 28px;background:#f7f6f2;color:#77736a;font-size:11px;line-height:1.5">Reply to this message to respond to the customer${email ? ` at <a href="mailto:${escapeHtml(email)}" style="color:#80600d">${escapeHtml(email)}</a>` : ' by phone'}.</td></tr>
  </table>
</body></html>`;
}

async function handleContact(req, res) {
  try {
    const body = await readJson(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new RequestError(400, 'Please check the form and try again.');
    }
    const name = clean(body.name, 120);
    const phone = clean(body.phone, 40);
    const email = clean(body.email, 254);
    const serviceKey = clean(body.service, 60);
    const service = Object.hasOwn(serviceNames, serviceKey) ? serviceNames[serviceKey] : '';
    const pickup = clean(body.pickup, 200);
    const destination = clean(body.destination, 200);
    const date = clean(body.date, 10);
    const details = clean(body.details, 1000);

    if (name.length < 2) throw new RequestError(400, 'Please enter your name.');
    if (!/^[+()\d.\s-]{7,40}$/.test(phone)) {
      throw new RequestError(400, 'Please enter a valid phone number.');
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      throw new RequestError(400, 'Please enter a valid email address.');
    }
    if (!service) throw new RequestError(400, 'Please select a service.');
    if (!pickup || !destination) throw new RequestError(400, 'Please enter your pickup and destination.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
      throw new RequestError(400, 'Please enter a valid travel date.');
    }

    const subjectName = name.replace(/[\r\n]+/g, ' ');
    const fromAddress = requiredEnv('EMAIL_FROM_ADDRESS');
    await mailTransport().sendMail({
      from: { name: requiredEnv('EMAIL_FROM_NAME'), address: fromAddress },
      to: fromAddress,
      replyTo: email || undefined,
      subject: `Website enquiry: ${service} — ${subjectName}`,
      text: [
        'New website enquiry for The Don Transportation Services',
        '',
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Email: ${email || 'Not provided'}`,
        `Service: ${service}`,
        `Pickup: ${pickup}`,
        `Destination: ${destination}`,
        `Travel date: ${date}`,
        `Passengers / parcel details: ${details || 'Not provided'}`,
        '',
      ].join('\n'),
      html: emailHtml({ name, phone, email, service, pickup, destination, date, details }),
    });

    json(res, 200, { ok: true, message: 'Your enquiry has been sent. The Don team will be in touch shortly.' });
  } catch (error) {
    if (error instanceof RequestError) {
      json(res, error.status, { ok: false, message: error.message });
      return;
    }

    console.error(`Contact email delivery failed (${error.code || error.name || 'unknown error'}).`);
    json(res, 502, { ok: false, message: 'We could not send your enquiry right now. Please call or WhatsApp us instead.' });
  }
}

function serveStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  let filePath;
  if (pathname === '/' || pathname === '/index.html') filePath = path.join(root, 'index.html');
  else if (pathname === '/style.css' || pathname === '/main.js') filePath = path.join(root, pathname.slice(1));
  else if (pathname.startsWith('/branding/')) {
    filePath = path.resolve(root, pathname.slice(1));
    if (!filePath.startsWith(brandRoot + path.sep) || !mimeTypes[path.extname(filePath)]) {
      res.writeHead(404).end('Not found');
      return;
    }
  } else {
    res.writeHead(404).end('Not found');
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath)],
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
}

const server = http.createServer((req, res) => {
  if (req.url === '/api/health' && req.method === 'GET') {
    json(res, 200, { ok: true });
    return;
  }
  if (req.url === '/api/contact') {
    if (req.method !== 'POST') {
      json(res, 405, { ok: false, message: 'Method not allowed.' });
      return;
    }
    handleContact(req, res);
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }
  serveStatic(req, res);
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, '0.0.0.0', () => {
  console.log(`The Don website is running on port ${port}`);
});
