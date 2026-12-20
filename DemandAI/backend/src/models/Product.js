import mongoose from "mongoose";
const schema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  category: { type: String, default: "Other" },
  price: { type: Number, required: true },
  stock: { type: Number, default: 0 }
}, { timestamps: true });
export default mongoose.model("Product", schema);
