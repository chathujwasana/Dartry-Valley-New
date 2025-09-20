// backend/routes/auth.js
import express from "express";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "../models/User.js";
import dotenv from "dotenv";
dotenv.config();

const router = express.Router();

/* =======================
   Config
======================= */
const JWT_SECRET = process.env.JWT_SECRET || "change-me";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "90d";
const ISSUE_TOKEN_ON_REGISTER = process.env.ISSUE_TOKEN_ON_REGISTER === "1";
const VERIFICATION_CODE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const IS_PROD = process.env.NODE_ENV === "production";

/* =======================
   Mail Transport (optional)
======================= */
/* Mail transport: Gmail (if EMAIL_* provided) else Mailtrap Sandbox */

let transporter;

if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  // Gmail (use an App Password!)
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  console.log("[auth] SMTP: using Gmail");
} else {
  // Dev fallback: Mailtrap Sandbox
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "sandbox.smtp.mailtrap.io",
    port: Number(process.env.SMTP_PORT || 2525),
    auth: {
      user: process.env.SMTP_USER || "32d6c66c76c436",
      pass: process.env.SMTP_PASS || "b4ee079820bbeb",
    },
  });
  console.log("[auth] SMTP: using Mailtrap Sandbox");
}

try {
  await transporter.verify();
  console.log("[auth] SMTP ready");
} catch (e) {
  console.warn("[auth] SMTP verify failed:", e?.message);
}

/* =======================
   Helpers
======================= */
function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

async function sendVerificationEmail({ to, name, code }) {
  if (!transporter) return; // skip silently if not configured
  const subject = "Verify your Dartry Valley account";
  const text = `Hello ${name},

Your verification code is: ${code}

This code expires in 15 minutes.

If you did not request this, you can ignore this email.`;
  const html = `
    <p>Hello ${name},</p>
    <p>Your verification code is: <b style="font-size:18px">${code}</b></p>
    <p>This code expires in 15 minutes.</p>
    <p>If you did not request this, you can ignore this email.</p>
  `;
  await transporter.sendMail({
    from:
      process.env.FROM_EMAIL ||
      process.env.EMAIL_USER ||
      "Dartry Valley <no-reply@dartry.local>",
    to,
    subject,
    text,
    html,
  });
}

function msRemaining(date) {
  if (!date) return 0;
  const diff = new Date(date).getTime() - Date.now();
  return diff > 0 ? diff : 0;
}

/* =======================
   Auth middleware
======================= */
function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token)
    return res.status(401).json({ success: false, message: "Missing token" });
  try {
    req.auth = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token" });
  }
}

/* =======================
   Routes
======================= */

// quick per-scope health
router.get("/healthz", (req, res) => res.json({ status: "ok" }));

// Debug echo: /api/auth/register?debug=1 (only non-production)
router.post("/register", (req, res, next) => {
  if (!IS_PROD && req.query.debug === "1") {
    const { password, ...rest } = req.body || {};
    console.log("DD /register payload:", rest);
    return res.status(200).json({
      success: true,
      note: "Debug only. User NOT created.",
      received: rest,
      timestamp: new Date().toISOString(),
    });
  }
  return next();
});

// Register
router.post("/register", async (req, res) => {
  try {
    let { name, email, contact_number, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: name, email, password",
      });
    }

    name = String(name).trim();
    email = normalizeEmail(email);
    contact_number = (contact_number || "").trim();

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const exists = await User.findOne({ email }).lean();
    if (exists) {
      return res
        .status(409)
        .json({ success: false, message: "Email already registered" });
    }

    // Create user (assumes password hash in pre('save') hook)
    const user = await User.create({
      name,
      email,
      contact_number,
      password,
      email_verified: false,
    });

    // Issue a 6-digit verification code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    user.verification_code = code;
    user.verification_expires = new Date(Date.now() + VERIFICATION_CODE_TTL_MS);
    await user.save();

    // Best-effort email
    try {
      await sendVerificationEmail({ to: user.email, name: user.name, code });
    } catch (mailErr) {
      console.warn("[auth] sendVerificationEmail failed:", mailErr?.message);
    }

    // Optional: also issue token on register
    const token = ISSUE_TOKEN_ON_REGISTER ? signToken(user) : undefined;

    // Dev helper: expose code to speed up testing
    if (!IS_PROD) {
      res.set("X-Dartry-Code", code);
    }

    return res.status(201).json({
      success: true,
      message: "Account created. We sent a verification code to your email.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        contact_number: user.contact_number,
        email_verified: user.email_verified,
      },
      token,
      dev_code: IS_PROD ? undefined : code,
    });
  } catch (err) {
    if (
      err?.code === 11000 &&
      (err?.keyPattern?.email || err?.keyValue?.email)
    ) {
      return res
        .status(409)
        .json({ success: false, message: "Email already registered" });
    }
    console.error("[/api/auth/register] error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    let { email, password } = req.body || {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Missing email or password" });
    }
    email = normalizeEmail(email);

    const user = await User.findOne({ email });
    if (!user)
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });

    const ok = await user.correctPassword(password);
    if (!ok)
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });

    const token = signToken(user);
    return res.json({
      success: true,
      message: "Logged in",
      user: user.toJSON(),
      token,
    });
  } catch (err) {
    console.error("[/api/auth/login] error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// Verify email (6-digit code)
router.post("/verify-email", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const code = String(req.body?.code || "").trim();

    if (!email || !code) {
      return res
        .status(400)
        .json({ success: false, message: "Missing email or code" });
    }

    const user = await User.findOne({ email });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    if (!user.verification_code || !user.verification_expires) {
      return res
        .status(400)
        .json({ success: false, message: "No verification code set" });
    }

    // Prefer model method if available, else TTL check
    const expired =
      typeof user.isVerificationCodeExpired === "function"
        ? user.isVerificationCodeExpired()
        : Date.now() > new Date(user.verification_expires).getTime();

    if (expired)
      return res
        .status(400)
        .json({ success: false, message: "Verification code expired" });
    if (code !== user.verification_code) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid verification code" });
    }

    user.email_verified = true;
    user.verification_code = null;
    user.verification_expires = null;
    await user.save();

    return res.json({ success: true, message: "Email verified successfully" });
  } catch (err) {
    console.error("[/api/auth/verify-email] error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// Resend verification code
router.post("/resend-verification", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email)
      return res.status(400).json({ success: false, message: "Missing email" });

    const user = await User.findOne({ email });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    if (user.email_verified) {
      return res
        .status(400)
        .json({ success: false, message: "Email is already verified" });
    }

    const remainingMs = msRemaining(user.verification_expires);
    if (user.verification_code && remainingMs > 60 * 1000) {
      const remainingSec = Math.ceil(remainingMs / 1000);
      return res.status(200).json({
        success: true,
        message: `A verification code was already sent. Try again in ${remainingSec}s.`,
      });
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    user.verification_code = code;
    user.verification_expires = new Date(Date.now() + VERIFICATION_CODE_TTL_MS);
    await user.save();

    try {
      await sendVerificationEmail({ to: user.email, name: user.name, code });
    } catch (mailErr) {
      console.warn("[auth] sendVerificationEmail failed:", mailErr?.message);
    }

    if (!IS_PROD) res.set("X-Dartry-Code", code);

    return res.json({
      success: true,
      message: "Verification code resent",
      dev_code: IS_PROD ? undefined : code,
    });
  } catch (err) {
    console.error("[/api/auth/resend-verification] error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// Current user
router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.auth.sub);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    return res.json({ success: true, user: user.toJSON() });
  } catch (err) {
    console.error("[/api/auth/me] error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
