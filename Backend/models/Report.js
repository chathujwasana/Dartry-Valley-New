// Backend/models/Report.js
import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  label: { type: String, required: true }, // "Best", "Below Best", "Poor"
  confidence: { type: Number, required: true }, // 0–1
  created_at: { type: Date, default: Date.now },
  batch_id: { type: String, default: "default" },
  type: { type: String, default: "tea_quality" },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
});

export default mongoose.model("Report", reportSchema);
