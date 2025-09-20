import mongoose from "mongoose";

const ProbabilitySchema = new mongoose.Schema(
  { label: String, score: Number },
  { _id: false }
);

const DiseasePredictionSchema = new mongoose.Schema(
  {
    userId: { type: String, default: null },
    imagePath: String,
    label: String,
    confidence: Number,
    probabilities: [ProbabilitySchema],
    type: { type: String, default: "tea_disease" },
    created_at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const DiseasePrediction = mongoose.model("DiseasePrediction", DiseasePredictionSchema);
export default DiseasePrediction;
