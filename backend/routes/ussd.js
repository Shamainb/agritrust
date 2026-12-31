const router = require("express").Router();
const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "db",
  database: process.env.DB_NAME || "agritrust",
  password: process.env.DB_PASSWORD || "postgres",
  port: process.env.DB_PORT || 5432,
});

router.post("/", async (req, res) => {
  const { text } = req.body;

  const parts = text ? text.split("*") : [];
  const farmerId = parts[0] ? parts[0].toUpperCase().trim() : null;
  const menuChoice = parts[1] || null;

  let response = "";

  try {
    if (!text || text === "") {
      response = `CON Welcome to AgriTrust
Your Digital Farming Records

Enter your Farmer ID:
(e.g. AGR-6871)`;
    }

    else if (parts.length === 1) {
      const result = await pool.query(
        "SELECT * FROM farmers WHERE farmer_id = $1",
        [farmerId]
      );

      if (!result.rows.length) {
        response = `END Farmer ID not found.
Please check your ID and try again.
Dial *123# to retry.`;
      } else {
        const farmer = result.rows[0];
        response = `CON Hello ${farmer.name}!
Farmer ID: ${farmer.farmer_id}

Select an option:
1. My Sales
2. My Contracts
3. My Loans
4. My Harvest`;
      }
    }

    else if (parts.length === 2) {
      const farmerResult = await pool.query(
        "SELECT * FROM farmers WHERE farmer_id = $1",
        [farmerId]
      );

      if (!farmerResult.rows.length) {
        response = `END Farmer ID not found.`;
      } else {
        const farmer = farmerResult.rows[0];

        if (menuChoice === "1") {
          const sales = await pool.query(
            `SELECT grade, price_per_kg, fairness, sale_date, total_value
             FROM sales WHERE farmer_id = $1
             ORDER BY sale_date DESC LIMIT 5`,
            [farmer.farmer_id]
          );

          if (!sales.rows.length) {
            response = `END No sales recorded yet.
Dial *123# to go back.`;
          } else {
            let saleText = `CON Latest Sales for ${farmer.name}:\n`;
            sales.rows.forEach((s, i) => {
              saleText += `${i + 1}. Grade ${s.grade} | $${Number(s.price_per_kg).toFixed(2)}/kg | ${s.fairness}\n`;
            });
            saleText += `\n0. Back to Menu`;
            response = saleText;
          }
        }

        else if (menuChoice === "2") {
          const contracts = await pool.query(
            `SELECT buyer, grade, value, status
             FROM contracts WHERE farmer_id = $1
             ORDER BY created_at DESC LIMIT 5`,
            [farmer.farmer_id]
          );

          if (!contracts.rows.length) {
            response = `END No contracts recorded yet.
Dial *123# to go back.`;
          } else {
            let text = `CON Contracts for ${farmer.name}:\n`;
            contracts.rows.forEach((c, i) => {
              text += `${i + 1}. ${c.buyer} | Grade ${c.grade} | $${Number(c.value).toLocaleString()} | ${c.status}\n`;
            });
            text += `\n0. Back to Menu`;
            response = text;
          }
        }

        else if (menuChoice === "3") {
          const loans = await pool.query(
            `SELECT type, amount, status
             FROM loans WHERE farmer_id = $1
             ORDER BY created_at DESC LIMIT 5`,
            [farmer.farmer_id]
          );

          if (!loans.rows.length) {
            response = `END No loans recorded yet.
Dial *123# to go back.`;
          } else {
            let text = `CON Input Loans for ${farmer.name}:\n`;
            loans.rows.forEach((l, i) => {
              text += `${i + 1}. ${l.type} | $${Number(l.amount).toLocaleString()} | ${l.status}\n`;
            });
            text += `\n0. Back to Menu`;
            response = text;
          }
        }

        else if (menuChoice === "4") {
          const harvests = await pool.query(
            `SELECT season, grade, weight_kg, warehouse
             FROM harvests WHERE farmer_id = $1
             ORDER BY created_at DESC LIMIT 5`,
            [farmer.farmer_id]
          );

          if (!harvests.rows.length) {
            response = `END No harvest records yet.
Dial *123# to go back.`;
          } else {
            let text = `CON Harvest Records for ${farmer.name}:\n`;
            harvests.rows.forEach((h, i) => {
              text += `${i + 1}. Season ${h.season} | Grade ${h.grade} | ${Number(h.weight_kg).toLocaleString()}kg\n`;
            });
            text += `\n0. Back to Menu`;
            response = text;
          }
        }

        else if (menuChoice === "0") {
          response = `CON Hello ${farmer.name}!
Farmer ID: ${farmer.farmer_id}

Select an option:
1. My Sales
2. My Contracts
3. My Loans
4. My Harvest`;
        }

        else {
          response = `END Invalid option.
Dial *123# to try again.`;
        }
      }
    }

    else {
      response = `END Session ended.
Dial *123# to start again.`;
    }

  } catch (err) {
    console.error("USSD error:", err.message);
    response = `END Service temporarily unavailable.
Please try again later.`;
  }

  res.set("Content-Type", "text/plain");
  res.send(response);
});

module.exports = router;
