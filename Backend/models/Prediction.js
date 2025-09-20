import mongoose from "mongoose";

const ProbabilitySchema = new mongoose.Schema(
  { label: String, score: Number },
  { _id: false }
);

const PredictionSchema = new mongoose.Schema(
  {
    userId: { type: String, default: null }, // keep Node style
    batch_id: { type: String, default: "default" },
    type: { type: String, default: "tea_quality" },
    imagePath: String,
    label: String,
    confidence: Number,
    probabilities: [ProbabilitySchema],
    created_at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Prediction = mongoose.model("Prediction", PredictionSchema);
export default Prediction;
