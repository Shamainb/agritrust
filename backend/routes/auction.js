const router = require("express").Router();
const { Pool } = require("pg");
const { sendSMS, buildSaleMessage } = require("../services/sms.service");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "db",
  database: process.env.DB_NAME || "agritrust",
  password: process.env.DB_PASSWORD || "postgres",
  port: process.env.DB_PORT || 5432,
});

const MARKET_AVERAGES = { A: 3.20, B: 2.80, C: 2.40, D: 1.90 };

const MAX_DEVIATION = 0.30;

const validatePrice = (price_per_kg, grade) => {
  const market_avg = MARKET_AVERAGES[grade] || 3.00;
  const deviation = (market_avg - parseFloat(price_per_kg)) / market_avg;
  
  if (deviation > MAX_DEVIATION) {
    return {
      valid: false,
      warning: `Price $${price_per_kg}/kg is ${(deviation * 100).toFixed(1)}% below TIMB market average ($${market_avg}/kg). This requires a justification reason.`,
      deviation: parseFloat((deviation * 100).toFixed(1))
    };
  }
  return { valid: true, warning: null, deviation: parseFloat((deviation * 100).toFixed(1)) };
};

router.post("/sale", async (req, res) => {
  const {
    grower_number, grade, weight_kg, price_per_kg,
    floor, sale_date, buyer,
    source = "manual",
    submitted_by = "admin",
    reason = null,
  } = req.body;

  if (!grower_number || !weight_kg || !price_per_kg) {
    return res.status(400).json({ error: "grower_number, weight_kg and price_per_kg are required" });
  }

  try {
    const farmerResult = await pool.query(
      "SELECT * FROM farmers WHERE grower_number = $1 ORDER BY mosip_linked DESC, created_at DESC LIMIT 1",
      [grower_number]
    );

    if (!farmerResult.rows.length) {
      return res.status(404).json({
        error: `No farmer found with grower number: ${grower_number}`,
      });
    }

    const farmer = farmerResult.rows[0];

    const priceCheck = validatePrice(price_per_kg, grade);

    if (!priceCheck.valid && source !== "timb_webhook" && !reason) {
      return res.status(400).json({
        error: "Price validation failed",
        warning: priceCheck.warning,
        deviation: priceCheck.deviation,
        requires_reason: true,
        message: "This price is significantly below market average. Please provide a reason to proceed.",
      });
    }

    const total_value = parseFloat(weight_kg) * parseFloat(price_per_kg);
    const market_avg = MARKET_AVERAGES[grade] || 3.00;
    const ratio = parseFloat(price_per_kg) / market_avg;

    let fairness = "Fair";
    if (ratio >= 1.05) fairness = "Above Market";
    else if (ratio < 0.95) fairness = "Below Market";

    const sale_id = "SALE-" + Date.now().toString().slice(-6) + Math.floor(10 + Math.random() * 90);
    
    const saleResult = await pool.query(
      `INSERT INTO sales
        (sale_id, farmer_id, sale_date, floor, grade, weight_kg, price_per_kg,
         total_value, buyer, market_avg, fairness, source, submitted_by, reason, submitted_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        sale_id,
        farmer.farmer_id,
        sale_date || new Date().toISOString().split("T")[0],
        floor || "Auction Floor",
        grade,
        weight_kg,
        price_per_kg,
        total_value,
        buyer || "Unknown Buyer",
        market_avg,
        fairness,
        source,
        submitted_by,
        reason,
        new Date().toISOString(),
      ]
    );

    const sale = saleResult.rows[0];

    let smsResult = { success: false, error: "No phone number" };
    if (farmer.phone) {
      const message = buildSaleMessage({
        farmerName: farmer.name,
        growerNumber: farmer.grower_number,
        grade,
        weightKg: Number(weight_kg).toLocaleString(),
        pricePerKg: Number(price_per_kg).toFixed(2),
        totalValue: total_value.toFixed(2),
        marketAvg: market_avg.toFixed(2),
        fairness,
      });
      smsResult = await sendSMS(farmer.phone, message);
    }

    res.status(201).json({
      message: "Sale recorded successfully",
      farmer: {
        farmer_id: farmer.farmer_id,
        name: farmer.name,
        phone: farmer.phone,
        grower_number: farmer.grower_number,
      },
      sale,
      fairness,
      market_avg,
      price_deviation: priceCheck.deviation,
      price_warning: priceCheck.warning,
      audit: {
        source,
        submitted_by,
        submitted_at: new Date().toISOString(),
        reason: reason || null,
        price_validated: priceCheck.valid,
      },
      sms_sent: smsResult.success,
      sms_error: smsResult.error || null,
    });

  } catch (err) {
    console.error("Auction sale error:", err.message);
    if (err.message.includes("column") && err.message.includes("does not exist")) {
      return res.status(500).json({
        error: "Database migration required",
        message: "Please run: ALTER TABLE sales ADD COLUMN IF NOT EXISTS source VARCHAR(50) DEFAULT 'manual', ADD COLUMN IF NOT EXISTS submitted_by VARCHAR(100), ADD COLUMN IF NOT EXISTS reason TEXT, ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP;"
      });
    }
    res.status(500).json({ error: "Failed to process sale" });
  }
});

router.post("/webhook/timb", async (req, res) => {
  req.body.source = "timb_webhook";
  req.body.submitted_by = "TIMB Automatrix System";
  req.url = "/sale";
  router.handle(req, res);
});

router.get("/market-prices", (req, res) => {
  res.json({
    prices: MARKET_AVERAGES,
    currency: "USD",
    unit: "per kg",
    source: "TIMB Zimbabwe GRADELIST 2024",
    updated: new Date().toISOString(),
  });
});

router.get("/audit", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.sale_id, s.sale_date, s.grade, s.weight_kg, s.price_per_kg,
             s.total_value, s.fairness, s.market_avg,
             s.source, s.submitted_by, s.reason, s.submitted_at,
             f.name as farmer_name, f.grower_number
      FROM sales s
      JOIN farmers f ON s.farmer_id = f.farmer_id
      ORDER BY s.submitted_at DESC
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
