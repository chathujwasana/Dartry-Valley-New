import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

// DB
import { connectDB } from "./config/db.js";

// Routes
import authRoutes from "./routes/auth.js";
import predictRoutes from "./routes/predict.js";
import diseaseRoutes from "./routes/disease.js";
import reportsRoutes from "./routes/reports.js"; // ✅ ADDED

// Fix for __dirname in ES6 modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create Express app
const app = express();

// ================== DATABASE ==================
connectDB();

// ================== MIDDLEWARE ==================
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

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
app.use("/api/auth", authRoutes);

// Predict routes (proxy to Flask ML service)
app.use("/api/predict", predictRoutes);

// Disease routes
app.use("/api/disease", diseaseRoutes);

// Reports routes - ✅ ADDED
app.use("/api/reports", reportsRoutes);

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
      disease: "/api/disease",
      reports: "/api/reports", // ✅ ADDED
      health: "/api/health",
      test: "/api/test-body",
    },
  });
});

// ================== SERVER START ==================
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔧 Test body parsing: http://localhost:${PORT}/api/test-body`);
  console.log(`📊 Reports endpoint: http://localhost:${PORT}/api/reports`); // ✅ ADDED
  console.log(`🤖 Prediction endpoint: http://localhost:7001/api/predict/quality`);
});