// backend/routes/auth.js
import express from "express";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "../models/User.js";

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "change-me";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "90d";

let transporter = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
}

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

async function sendVerificationEmail({ to, name, code }) {
  if (!transporter) { console.warn("[auth] No EMAIL_USER/EMAIL_PASS – skipping email send."); return; }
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
  await transporter.sendMail({ from: process.env.EMAIL_USER, to, subject, text, html });
}

function requireAuth(req, res, next) {
  try {
    const auth = req.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
    if (!token) return res.status(401).json({ success: false, message: "Missing token" });
    req.auth = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}

// dd-style probe
router.post("/register", (req, res, next) => {
  if (process.env.NODE_ENV !== "production" && req.query.debug === "1") {
    const { password, ...rest } = req.body || {};
    console.log("DD /register payload:", rest);
    return res.status(200).json({
      success: true, note: "Debug only. User NOT created.",
      received: rest, timestamp: new Date().toISOString(),
    });
  }
  next();
});

// Register
router.post("/register", async (req, res) => {
  try {
    let { name, email, contact_number, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Missing required fields: name, email, password" });
    }
    name = String(name).trim();
    email = String(email).trim().toLowerCase();
    contact_number = contact_number?.trim() || "";

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ success: false, message: "Email already registered" });

    const user = await User.create({
      name, email, contact_number, password, // model hashes password in pre('save')
      email_verified: false,
    });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    user.verification_code = code;
    user.verification_expires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    try { await sendVerificationEmail({ to: user.email, name: user.name, code }); }
    catch (mailErr) { console.warn("[auth] sendVerificationEmail failed:", mailErr?.message); }

    const token = signToken(user); // or omit if you only want token after verify
    return res.status(201).json({
      success: true,
      message: "Account created. We sent a verification code to your email.",
      user: user.toJSON(),
      token
    });
  } catch (err) {
    if (err?.code === 11000 && err?.keyPattern?.email) {
      return res.status(409).json({ success: false, message: "Email already registered" });
    }
    console.error("[/api/auth/register] error:", err);
    return res.status(500).json({
      success: false, message: "Server error",
      ...(process.env.NODE_ENV !== "production" ? { details: { name: err?.name, msg: err?.message, code: err?.code, errors: err?.errors } } : {})
    });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    let { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ success: false, message: "Missing email or password" });
    email = String(email).trim().toLowerCase();

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ success: false, message: "Invalid credentials" });

    const ok = await user.correctPassword(password);
    if (!ok) return res.status(401).json({ success: false, message: "Invalid credentials" });

    const token = signToken(user);
    return res.json({ success: true, message: "Logged in", user: user.toJSON(), token });
  } catch (err) {
    console.error("[/api/auth/login] error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// Verify email
router.post("/verify-email", async (req, res) => {
  try {
    const { email, code } = req.body || {};
    if (!email || !code) return res.status(400).json({ success: false, message: "Missing email or code" });
    const emailNorm = String(email).trim().toLowerCase();

    const user = await User.findOne({ email: emailNorm });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (!user.verification_code || !user.verification_expires) {
      return res.status(400).json({ success: false, message: "No verification code set" });
    }
    if (user.isVerificationCodeExpired()) {
      return res.status(400).json({ success: false, message: "Verification code expired" });
    }
    if (String(code).trim() !== user.verification_code) {
      return res.status(400).json({ success: false, message: "Invalid verification code" });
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

// Resend verification
router.post("/resend-verification", async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ success: false, message: "Missing email" });
    const emailNorm = String(email).trim().toLowerCase();

    const user = await User.findOne({ email: emailNorm });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (user.email_verified) return res.status(400).json({ success: false, message: "Email is already verified" });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    user.verification_code = code;
    user.verification_expires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    try { await sendVerificationEmail({ to: user.email, name: user.name, code }); }
    catch (mailErr) { console.warn("[auth] sendVerificationEmail failed:", mailErr?.message); }

    return res.json({ success: true, message: "Verification code resent" });
  } catch (err) {
    console.error("[/api/auth/resend-verification] error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// Me
router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.auth.sub);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    return res.json({ success: true, user: user.toJSON() });
  } catch (err) {
    console.error("[/api/auth/me] error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
