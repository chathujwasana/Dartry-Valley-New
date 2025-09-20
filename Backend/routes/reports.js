// Backend/routes/reports.js
import express from "express";
import Prediction from "../models/Prediction.js";

const router = express.Router();

// ✅ This should be "/" because we mount it at "/api/reports" in server.js
router.get("/", async (req, res) => {
  try {
    const { start, end, grade } = req.query;

    const filter = {};
    if (start && end) {
      filter.createdAt = { // ✅ Use createdAt (not created_at)
        $gte: new Date(start),
        $lte: new Date(end),
      };
    }
    if (grade) {
      filter.label = grade;
    }

    const reports = await Prediction.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: reports });
  } catch (err) {
    console.error("Error in /api/reports:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;