import express from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import Prediction from "../models/Prediction.js"; // for quality
import DiseasePrediction from "../models/DiseasePrediction.js"; // separate model/schema for disease

const router = express.Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) =>
      cb(null, Date.now() + "-" + (file.originalname || "image.jpg")),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// ---------- QUALITY ----------
router.post("/quality", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file" });
    }

    const form = new FormData();
    form.append("image", fs.createReadStream(req.file.path));

    const mlRes = await axios.post(
      `${process.env.ML_SERVICE_URL}/quality`,  // ✅ forward to Flask quality route
      form,
      { headers: form.getHeaders(), timeout: 20000 }
    );

    if (!mlRes.data?.success) {
      return res.status(502).json({ success: false, error: "ML service failed", detail: mlRes.data });
    }

    const { label, confidence, probabilities } = mlRes.data.data;

    const saved = await Prediction.create({
      userId: req.user?.id || null,
      imagePath: `/uploads/${req.file.filename}`,
      label,
      confidence,
      probabilities,
      type: "tea_quality",
    });

    return res.status(200).json({
      success: true,
      data: {
        _id: saved._id,
        imageUrl: `${req.protocol}://${req.get("host")}${saved.imagePath}`,
        label,
        confidence,
        probabilities,
      },
    });
  } catch (err) {
    console.error("Quality Predict error:", err?.response?.data || err.message);
    return res.status(500).json({ success: false, error: err.message || "Server error" });
  }
});

// ---------- DISEASE ----------
router.post("/disease", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file" });
    }

    const form = new FormData();
    form.append("image", fs.createReadStream(req.file.path));

    const mlRes = await axios.post(
      `${process.env.ML_SERVICE_URL}/disease`,  // ✅ forward to Flask disease route
      form,
      { headers: form.getHeaders(), timeout: 20000 }
    );

    if (!mlRes.data?.success) {
      return res.status(502).json({ success: false, error: "ML service failed", detail: mlRes.data });
    }

    const { label, confidence, probabilities } = mlRes.data.data;

    const saved = await DiseasePrediction.create({
      userId: req.user?.id || null,
      imagePath: `/uploads/${req.file.filename}`,
      label,
      confidence,
      probabilities,
      type: "tea_disease",
    });

    return res.status(200).json({
      success: true,
      data: {
        _id: saved._id,
        imageUrl: `${req.protocol}://${req.get("host")}${saved.imagePath}`,
        label,
        confidence,
        probabilities,
      },
    });
  } catch (err) {
    console.error("Disease Predict error:", err?.response?.data || err.message);
    return res.status(500).json({ success: false, error: err.message || "Server error" });
  }
});

export default router;
