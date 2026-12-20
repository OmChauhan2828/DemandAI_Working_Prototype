import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import multer from "multer";
import fs from "fs";
import csv from "csv-parser";
import Product from "./src/models/Product.js";
import Sale from "./src/models/Sale.js";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
const upload = multer({ dest: "uploads/" });

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "DemandAI API" }));

app.post("/api/demo", async (_req, res) => {
  try {
    await Product.deleteMany({});
    await Sale.deleteMany({});
    const products = [
      { name: "Laptop", category: "Electronics", price: 50000, stock: 100 },
      { name: "Wireless Mouse", category: "Accessories", price: 500, stock: 35 },
      { name: "Keyboard", category: "Accessories", price: 1200, stock: 80 },
      { name: "Monitor", category: "Electronics", price: 12000, stock: 18 }
    ];
    await Product.insertMany(products);
    const sales = [];
    for (let m = 0; m < 6; m++) {
      for (let d = 1; d <= 12; d++) {
        const date = new Date(Date.UTC(2026, m, d * 2));
        for (let p = 0; p < products.length; p++) {
          const base = [4, 18, 10, 6][p];
          const quantity = Math.max(1, Math.round(base + m * (p === 0 ? 1 : 0.3) + ((d + p) % 5) - 2));
          sales.push({
            date, product: products[p].name, category: products[p].category,
            price: products[p].price, quantity, discount: (d % 4) * 2,
            region: ["North", "West", "South", "East"][(d + p) % 4]
          });
        }
      }
    }
    await Sale.insertMany(sales);
    res.json({ message: "Demo data loaded", products: products.length, sales: sales.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/overview", async (_req, res) => {
  try {
    const [sales, products] = await Promise.all([Sale.find().lean(), Product.find().lean()]);
    const revenue = sales.reduce((s, x) => s + x.price * x.quantity * (1 - (x.discount || 0) / 100), 0);
    res.json({
      revenue, units: sales.reduce((s, x) => s + x.quantity, 0),
      productCount: products.length, lowStock: products.filter(p => p.stock < 25).length,
      salesCount: sales.length
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/sales", async (_req, res) => {
  try {
    const rows = await Sale.find().sort({ date: 1 }).lean();
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/products", async (_req, res) => {
  try { res.json(await Product.find().sort({ name: 1 }).lean()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/upload", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "CSV file is required" });
  const rows = [];
  try {
    await new Promise((resolve, reject) => {
      fs.createReadStream(req.file.path).pipe(csv()).on("data", r => rows.push(r)).on("end", resolve).on("error", reject);
    });
    const normalized = rows.map(r => ({
      date: new Date(r.date), product: String(r.product || "").trim(),
      category: r.category || "Other", price: Number(r.price), quantity: Number(r.quantity),
      discount: Number(r.discount || 0), region: r.region || "Unknown"
    })).filter(r => r.product && !Number.isNaN(r.date.getTime()) && Number.isFinite(r.price) && Number.isFinite(r.quantity));
    if (!normalized.length) return res.status(400).json({ error: "No valid rows. Check CSV headers and values." });
    await Sale.insertMany(normalized);
    res.json({ message: "CSV imported", imported: normalized.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
  finally { fs.promises.unlink(req.file.path).catch(() => {}); }
});

app.post("/api/forecast", async (req, res) => {
  try {
    const { product, horizon = 30 } = req.body;
    const [sales, products] = await Promise.all([
      Sale.find({ product }).sort({ date: 1 }).lean(),
      Product.findOne({ name: product }).lean()
    ]);
    if (!sales.length) return res.status(404).json({ error: "No sales history for this product. Load demo data or upload a CSV." });
    const response = await fetch(`${process.env.ML_SERVICE_URL || "http://127.0.0.1:8000"}/predict`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product, horizon: Number(horizon), sales: sales.map(s => ({ date: s.date, quantity: s.quantity })) })
    });
    if (!response.ok) throw new Error("ML service returned an error");
    const forecast = await response.json();
    res.json({ ...forecast, currentStock: products?.stock ?? 0, stockGap: Math.max(0, forecast.predictedDemand - (products?.stock ?? 0)) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/demandai")
  .then(() => app.listen(port, () => console.log(`DemandAI API running on http://localhost:${port}`)))
  .catch(err => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
