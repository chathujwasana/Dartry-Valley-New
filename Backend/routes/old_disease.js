
import express from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";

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
    if (!req.file) return res.status(400).json({ success: false, error: "No file" });

    const form = new FormData();
    form.append("image", fs.createReadStream(req.file.path));

    const mlRes = await axios.post(
      `${process.env.ML_SERVICE_URL}/disease`,
      form,
      { headers: form.getHeaders(), timeout: 20000 }
    );

    res.json(mlRes.data);
  } catch (err) {
    console.error("Disease predict error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
