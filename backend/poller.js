const { Pool } = require("pg");
const { sendSMS, buildSaleMessage } = require("./services/sms.service");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "db",
  database: process.env.DB_NAME || "agritrust",
  password: process.env.DB_PASSWORD || "postgres",
  port: process.env.DB_PORT || 5432,
});

let MARKET_PRICES = { A: 3.20, B: 2.80, C: 2.40, D: 1.90 };

const processedSales = new Set();

const getMockAuctionFeed = async () => {
  try {
    const farmers = await pool.query("SELECT grower_number, name FROM farmers WHERE grower_number IS NOT NULL AND grower_number != ''");
    if (!farmers.rows.length) return [];

    const count = Math.floor(Math.random() * 3) + 1;
    const sales = [];

    for (let i = 0; i < count; i++) {
      const farmer = farmers.rows[Math.floor(Math.random() * farmers.rows.length)];
      const grades = ["A", "B", "C", "D"];
      const grade = grades[Math.floor(Math.random() * grades.length)];
      const marketPrice = MARKET_PRICES[grade];

      const variation = 0.85 + Math.random() * 0.30;
      const price_per_kg = parseFloat((marketPrice * variation).toFixed(2));
      const weight_kg = Math.floor(100 + Math.random() * 900);

      const saleKey = `${farmer.grower_number}-${Date.now()}-${i}`;
      if (!processedSales.has(saleKey)) {
        sales.push({
          sale_key: saleKey,
          grower_number: farmer.grower_number,
          grade,
          weight_kg,
          price_per_kg,
          floor: ["Harare Auction Floor", "Marondera Floor", "Bindura Floor"][Math.floor(Math.random() * 3)],
          buyer: ["Tobacco Sales Ltd", "ZimLeaf Corp", "Golden Leaf Inc"][Math.floor(Math.random() * 3)],
          sale_date: new Date().toISOString().split("T")[0],
        });
      }
    }
    return sales;
  } catch (err) {
    console.error("Mock feed error:", err.message);
    return [];
  }
};

const processSale = async (saleData) => {
  const { sale_key, grower_number, grade, weight_kg, price_per_kg, floor, buyer, sale_date } = saleData;

  try {
    const farmerResult = await pool.query(
      "SELECT * FROM farmers WHERE grower_number = $1",
      [grower_number]
    );

    if (!farmerResult.rows.length) {
      console.log(`ΓÜá∩╕Å  No farmer found for grower number: ${grower_number}`);
      return null;
    }

    const farmer = farmerResult.rows[0];
    const market_avg = MARKET_PRICES[grade] || 3.00;
    const total_value = parseFloat(weight_kg) * parseFloat(price_per_kg);
    const ratio = price_per_kg / market_avg;

    let fairness = "Fair";
    if (ratio >= 1.05) fairness = "Above Market";
    else if (ratio < 0.95) fairness = "Below Market";

    const sale_id = "SALE-" + Math.floor(1000 + Math.random() * 9000);
    const saleResult = await pool.query(
      `INSERT INTO sales (sale_id, farmer_id, sale_date, floor, grade, weight_kg, price_per_kg, total_value, buyer, market_avg, fairness)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [sale_id, farmer.farmer_id, sale_date, floor, grade, weight_kg, price_per_kg, total_value, buyer, market_avg, fairness]
    );

    processedSales.add(sale_key);

    let smsSent = false;
    if (farmer.phone) {
      const message = buildSaleMessage({
        farmerName: farmer.name,
        growerNumber: farmer.grower_number,
        grade,
        weightKg: Number(weight_kg).toLocaleString(),
        pricePerKg: price_per_kg.toFixed(2),
        totalValue: total_value.toFixed(2),
        marketAvg: market_avg.toFixed(2),
        fairness,
      });
      const smsResult = await sendSMS(farmer.phone, message);
      smsSent = smsResult.success;
    }

    const result = {
      farmer_name: farmer.name,
      farmer_id: farmer.farmer_id,
      grower_number,
      grade,
      weight_kg,
      price_per_kg,
      total_value: total_value.toFixed(2),
      market_avg,
      fairness,
      sms_sent: smsSent,
      sale_id,
      processed_at: new Date().toISOString(),
    };

    console.log(`Γ£à Sale processed: ${farmer.name} | Grade ${grade} | $${price_per_kg}/kg | ${fairness} | SMS: ${smsSent ? "Sent" : "Failed"}`);
    return result;

  } catch (err) {
    console.error(`Γ¥î Error processing sale for ${grower_number}:`, err.message);
    return null;
  }
};

const recentActivity = [];
const MAX_ACTIVITY = 50;

const pollAuctionSystem = async () => {
  console.log(`\n≡ƒöä [${new Date().toLocaleTimeString()}] Polling TIMB auction system...`);

  try {
    const sales = await getMockAuctionFeed();

    if (sales.length === 0) {
      console.log("   No new sales found.");
      return;
    }

    console.log(`   Found ${sales.length} new sale(s) to process...`);

    for (const sale of sales) {
      const result = await processSale(sale);
      if (result) {
        recentActivity.unshift(result);
        if (recentActivity.length > MAX_ACTIVITY) recentActivity.pop();
      }
    }
  } catch (err) {
    console.error("Polling error:", err.message);
  }
};

const startPoller = (intervalSeconds = 30) => {
  console.log(`\n≡ƒÜÇ AgriTrust Auto-Poller started`);
  console.log(`   Polling TIMB auction system every ${intervalSeconds} seconds`);
  console.log(`   Market prices: Grade A=$${MARKET_PRICES.A} | B=$${MARKET_PRICES.B} | C=$${MARKET_PRICES.C} | D=$${MARKET_PRICES.D}\n`);

  setTimeout(pollAuctionSystem, 5000); // Wait 5s for DB to be ready
  setInterval(pollAuctionSystem, intervalSeconds * 1000);
};

const getRecentActivity = () => recentActivity;

const updateMarketPrices = (prices) => {
  MARKET_PRICES = { ...MARKET_PRICES, ...prices };
  console.log("≡ƒôè Market prices updated:", MARKET_PRICES);
};

module.exports = { startPoller, getRecentActivity, updateMarketPrices, MARKET_PRICES };
