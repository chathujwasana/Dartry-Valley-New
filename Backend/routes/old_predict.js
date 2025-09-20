import express from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import Prediction from "../models/Prediction.js"; // ✅ use .js extension

const router = express.Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) =>
      cb(null, Date.now() + "-" + (file.originalname || "image.jpg")),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post("/quality", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file" });
    }

    // Forward to Flask
    const form = new FormData();
    form.append("image", fs.createReadStream(req.file.path));

    console.log("Forwarding file to Flask:", process.env.ML_SERVICE_URL);

    const mlRes = await axios.post(process.env.ML_SERVICE_URL, form, {
      headers: form.getHeaders(),
      timeout: 20000,
    });

    if (!mlRes.data?.success) {
      return res
        .status(502)
        .json({ success: false, error: "ML service failed", detail: mlRes.data });
    }

    const { label, confidence, probabilities } = mlRes.data.data;

    const saved = await Prediction.create({
      userId: req.user?.id || null,
      imagePath: "/uploads/" + req.file.filename,
      label,
      confidence,
      probabilities,
    });

    return res.status(200).json({
      success: true,
      data: {
        _id: saved._id,
        imageUrl: saved.imagePath,
        label,
        confidence,
        probabilities,
      },
    });
  } catch (err) {
    console.error("Predict error:", err?.response?.data || err.message);
    return res
      .status(500)
      .json({ success: false, error: err.message || "Server error" });
  }
});

export default router; // ✅ ESM export
