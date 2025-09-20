import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import axios from "axios";
import multer from "multer";
import FormData from "form-data";
import fs from "fs";

// Fix for __dirname in ES6 modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create Express app
const app = express();

// ================== DATABASE ==================
import { connectDB } from "./config/db.js";
connectDB();

// ================== MIDDLEWARE ==================
app.use(express.json({ limit: "50mb" })); // JSON bodies
app.use(express.urlencoded({ extended: true, limit: "50mb" })); // URL-encoded bodies

// CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:8081",
    credentials: true,
  })
);

// Static uploads
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ================== ROUTES ==================

// Auth routes
import authRoutes from "./routes/auth.js";
app.use("/api/auth", authRoutes);

// ---------------- Predict Route (proxy to Flask ML service) ----------------

// Multer setup for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) =>
      cb(null, Date.now() + "-" + (file.originalname || "image.jpg")),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// Predict route
app.post("/api/predict/quality", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No image uploaded" });
    }

    // Forward file to Flask ML service
    const form = new FormData();
    form.append("image", fs.createReadStream(req.file.path));

    const flaskURL = process.env.ML_SERVICE_URL || "http://127.0.0.1:7000/predict";
    const response = await axios.post(flaskURL, form, {
      headers: form.getHeaders(),
      timeout: 20000,
    });

    if (!response.data?.success) {
      return res.status(502).json({ success: false, error: "Flask service error", detail: response.data });
    }

    // Send result back to client
    return res.status(200).json({
      success: true,
      data: response.data.data,
    });
  } catch (err) {
    console.error("Prediction error:", err?.response?.data || err.message);
    return res.status(500).json({
      success: false,
      error: err.message || "Server error",
    });
  }
});

// ================== TEST/HEALTH ROUTES ==================

// Body test
app.post("/api/test-body", (req, res) => {
  console.log("Request body received:", req.body);
  res.json({
    success: true,
    message: "Body parsing is working!",
    receivedBody: req.body,
    timestamp: new Date().toISOString(),
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Dartry Valley API is running",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Dartry Valley API",
    endpoints: {
      auth: "/api/auth",
      predict: "/api/predict/quality",
      health: "/api/health",
      test: "/api/test-body",
    },
  });
});

// ================== SERVER START ==================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔧 Test body parsing: http://localhost:${PORT}/api/test-body`);
  // console.log(`🤖 Prediction endpoint: http://localhost:${PORT}/api/predict/quality`);
  console.log(`🤖 Prediction endpoint: http://localhost:7000/api/predict/quality`);
});
