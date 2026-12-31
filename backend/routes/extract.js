const router = require("express").Router();
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const upload = multer({
  dest: "/tmp/agritrust-extract/",
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error("Only PDF/JPG/PNG allowed"));
  },
});

const FIELD_PROMPTS = {
  contract: `You are a data extraction assistant. Extract fields from this document and return ONLY a valid JSON object with no explanation, no markdown, no backticks. Just raw JSON.

{
  "buyer": "company or person name",
  "contract_type": "Supply or Loan or Lease or Other",
  "value": "numeric amount only no dollar sign",
  "interest_rate": "numeric percentage only no percent sign",
  "repayment": "repayment terms as plain text",
  "start_date": "YYYY-MM-DD format or empty string",
  "end_date": "YYYY-MM-DD format or empty string",
  "grade": "A or B or C or D or empty string",
  "quantity_kg": "numeric kg only or empty string",
  "season": "year or season string like 2025/2026",
  "status": "Active or Pending or Completed or Defaulted"
}`,

  loan: `You are a data extraction assistant. Extract fields from this document and return ONLY a valid JSON object with no explanation, no markdown, no backticks. Just raw JSON.

{
  "type": "Fertiliser or Seed Pack or Chemicals or Equipment or Cash Advance or Other",
  "supplier": "supplier or lender name",
  "amount": "numeric amount only no dollar sign",
  "interest_rate": "numeric percentage only no percent sign",
  "outstanding_balance": "numeric amount only or empty string",
  "repayment_schedule": "repayment schedule as plain text",
  "issued_date": "YYYY-MM-DD format or empty string",
  "due_date": "YYYY-MM-DD format or empty string",
  "status": "Active or Repaid or Overdue or Defaulted"
}`,

  harvest: `You are a data extraction assistant. Extract fields from this document and return ONLY a valid JSON object with no explanation, no markdown, no backticks. Just raw JSON.

{
  "crop_type": "Tobacco or Maize or Soya Bean or Cotton or Other",
  "season": "year or season string like 2025/2026",
  "grade": "A or B or C or D or empty string",
  "hectares": "numeric hectares only or empty string",
  "weight_kg": "numeric kg only or empty string",
  "selling_price": "numeric price per kg only or empty string",
  "buyer": "buyer name or empty string",
  "delivered_date": "YYYY-MM-DD format or empty string",
  "warehouse": "warehouse or depot name or empty string"
}`,
};

router.post("/", upload.single("document"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const { record_type } = req.body;
  if (!FIELD_PROMPTS[record_type]) {
    return res.status(400).json({ error: "record_type must be contract, loan, or harvest" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY not set in environment" });
  }

  try {
    const fileBuffer = fs.readFileSync(req.file.path);
    const base64Data = fileBuffer.toString("base64");
    const mimeType = req.file.mimetype;

    const requestBody = {
      contents: [
        {
          parts: [
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            },
            {
              text: FIELD_PROMPTS[record_type],
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 1024,
      },
    };

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`;

    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || "Gemini API error");
    }

    const data = await response.json();

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    const cleaned = rawText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let extracted = {};
    try {
      extracted = JSON.parse(cleaned);
    } catch (parseErr) {
      console.error("JSON parse error:", cleaned);
      throw new Error("Could not parse extracted fields from document");
    }

    res.json({ extracted });

  } catch (err) {
    console.error("Extract error:", err.message);
    res.status(500).json({ error: err.message || "Extraction failed" });
  } finally {
    try { fs.unlinkSync(req.file.path); } catch (_) {}
  }
});

module.exports = router;