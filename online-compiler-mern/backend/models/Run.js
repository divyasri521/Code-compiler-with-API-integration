import mongoose from "mongoose";

const runSchema = new mongoose.Schema({
  user: { type: String, default: "guest" }, // You can extend with authentication later
  code: { type: String, required: true },
  language: { type: String, required: true },
  input: { type: String },
  output: { type: String },
  timestamp: { type: Date, default: Date.now },
});

export default mongoose.model("Run", runSchema);