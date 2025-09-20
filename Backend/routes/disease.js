import express from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import DiseasePrediction from "../models/DiseasePrediction.js";

const router = express.Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) =>
      cb(null, Date.now() + "-" + (file.originalname || "image.jpg")),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post("/", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file" });
    }

    const form = new FormData();
    form.append("image", fs.createReadStream(req.file.path));

    const mlRes = await axios.post(`${process.env.ML_SERVICE_URL}/disease`, form, {
      headers: form.getHeaders(),
      timeout: 20000,
    });

    if (!mlRes.data?.success) {
      return res.status(502).json({ success: false, error: "ML service failed", detail: mlRes.data });
    }

    const { label, confidence, probabilities } = mlRes.data.data;

    // ✅ Save to DB
    const saved = await DiseasePrediction.create({
      userId: req.user?.id || null,
      imagePath: `/uploads/${req.file.filename}`,
      label,
      confidence,
      probabilities,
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
