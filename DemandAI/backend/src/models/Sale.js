import mongoose from "mongoose";
const schema = new mongoose.Schema({
  date: { type: Date, required: true }, product: { type: String, required: true },
  category: String, price: { type: Number, required: true },
  quantity: { type: Number, required: true }, discount: { type: Number, default: 0 },
  region: { type: String, default: "Unknown" }
}, { timestamps: true });
export default mongoose.model("Sale", schema);
