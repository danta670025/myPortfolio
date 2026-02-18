const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

const env1 = path.resolve(__dirname, "server", ".env");
const env2 = path.resolve(__dirname, ".env");
const envPath = fs.existsSync(env1) ? env1 : env2;

const buf = fs.readFileSync(envPath);
let text = buf.toString("utf8");
if (text.includes("\u0000")) text = buf.toString("utf16le");

const parsed = dotenv.parse(text);
for (const k of Object.keys(parsed)) process.env[k] = parsed[k];

const express = require("express");
const bodyParser = require("body-parser");
const nodemailer = require("nodemailer");
const cors = require("cors");

console.log("SMTP_HOST=", process.env.SMTP_HOST || "(not set)");
console.log("SMTP_PORT=", process.env.SMTP_PORT || "(not set)");
console.log("SMTP_USER=", process.env.SMTP_USER || "(empty)");
console.log("SMTP_PASS set=", !!process.env.SMTP_PASS);

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.path);
  next();
});

const RATE_LIMIT_MAX = 3;
const RATE_LIMIT_WINDOW_MS = 24 * 60 * 60 * 1000;
const rateLimits = new Map();

app.use(express.static(__dirname));

const PORT = process.env.PORT || 3000;

function createTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const secure = (process.env.SMTP_SECURE || "true") === "true";
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

(async function verifyTransport() {
  const t = createTransporter();
  if (!t) return;
  try {
    await t.verify();
    console.log("SMTP transporter verified successfully");
  } catch (err) {
    console.error("SMTP transporter verification failed:", err?.message || err);
  }
})();

app.post("/send-quote", async (req, res) => {
  const data = req.body || {};

  const identifier = (data.Email && String(data.Email).trim().toLowerCase()) || req.ip || req.connection?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const existing = rateLimits.get(identifier) || [];
  const recent = existing.filter(ts => ts > windowStart);
  if (recent.length >= RATE_LIMIT_MAX) {
    return res.status(429).json({ ok: false, error: `Rate limit exceeded: max ${RATE_LIMIT_MAX} submissions per 24 hours for this identifier.` });
  }
  recent.push(now);
  rateLimits.set(identifier, recent);

  const transporter = createTransporter();
  if (!transporter) return res.status(500).json({ ok: false, error: "SMTP not configured" });

  const to = process.env.TO_EMAIL;
  const subject = `New quote request from ${data.Name || "Website"}`;

  const html = `
    <h2>New Quote Request</h2>
    <p><strong>Name:</strong> ${escapeHtml(data.Name || "")}</p>
    <p><strong>Email:</strong> ${escapeHtml(data.Email || "")}</p>
    <p><strong>Phone:</strong> ${escapeHtml(data.Phone || "")}</p>
    <p><strong>Budget:</strong> ${escapeHtml(data.Budget || "")}</p>
    <p><strong>Project Type:</strong> ${escapeHtml(data.Project_Type || "")}</p>
    <p><strong>Timeline:</strong> ${escapeHtml(data.Timeline || "")}</p>
    <h3>Project Description</h3>
    <p>${escapeHtml(data.Project_Description || "")}</p>
  `;

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_USER,
      to,
      subject,
      html,
    });
    res.json({ ok: true, id: info.messageId });
  } catch (err) {
    res.status(500).json({ ok: false, error: err?.message || String(err) });
  }
});

app.get("/health", (req, res) => res.json({ ok: true }));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "services.html"));
});

app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\n/g, "<br/>");
}
