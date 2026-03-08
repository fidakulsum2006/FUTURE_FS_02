require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");

const app = express();
const port = Number(process.env.PORT || 5000);
const adminApiKey = process.env.ADMIN_API_KEY || "";
let useInMemoryStore = false;
let memoryLeads = [];
let memoryNextId = 1;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || true,
  })
);
app.use(express.json());

function requireAdmin(req, res, next) {
  if (!adminApiKey) {
    return next();
  }

  const incomingKey = req.header("x-admin-api-key");
  if (incomingKey !== adminApiKey) {
    return res.status(401).json({ message: "Unauthorized admin request." });
  }

  return next();
}

app.get("/api/health", (_, res) => {
  res.json({ ok: true, mode: useInMemoryStore ? "memory" : "mysql" });
});

app.get("/api/leads", async (_, res) => {
  if (useInMemoryStore) {
    return res.json([...memoryLeads].sort((a, b) => b.id - a.id));
  }

  try {
    const [rows] = await pool.query(
      `SELECT id, name, email, source, status, last_note, next_follow_up, created_at
       FROM leads
       ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch leads", details: error.message });
  }
});

app.post("/api/leads", requireAdmin, async (req, res) => {
  const { name, email, source, status = "new" } = req.body;
  if (!name || !email || !source) {
    return res.status(400).json({ message: "name, email, and source are required." });
  }

  if (!["new", "contacted", "converted"].includes(status)) {
    return res.status(400).json({ message: "Invalid status value." });
  }

  if (useInMemoryStore) {
    const normalizedEmail = email.trim().toLowerCase();
    const duplicate = memoryLeads.some((lead) => lead.email === normalizedEmail);
    if (duplicate) {
      return res.status(409).json({ message: "A lead with this email already exists." });
    }

    const created = {
      id: memoryNextId++,
      name: name.trim(),
      email: normalizedEmail,
      source: source.trim(),
      status,
      last_note: null,
      next_follow_up: null,
      created_at: new Date().toISOString(),
    };
    memoryLeads.push(created);
    return res.status(201).json({ id: created.id, message: "Lead created." });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO leads (name, email, source, status)
       VALUES (?, ?, ?, ?)`,
      [name.trim(), email.trim().toLowerCase(), source.trim(), status]
    );

    res.status(201).json({ id: result.insertId, message: "Lead created." });
  } catch (error) {
    const isDuplicate = String(error.code || "").toUpperCase() === "ER_DUP_ENTRY";
    res.status(isDuplicate ? 409 : 500).json({
      message: isDuplicate ? "A lead with this email already exists." : "Failed to create lead.",
      details: error.message,
    });
  }
});

app.put("/api/leads/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!id || !["new", "contacted", "converted"].includes(status)) {
    return res.status(400).json({ message: "Valid lead id and status are required." });
  }

  if (useInMemoryStore) {
    const lead = memoryLeads.find((item) => item.id === id);
    if (!lead) {
      return res.status(404).json({ message: "Lead not found." });
    }
    lead.status = status;
    return res.json({ message: "Lead updated." });
  }

  try {
    const [result] = await pool.query(`UPDATE leads SET status = ? WHERE id = ?`, [status, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Lead not found." });
    }
    res.json({ message: "Lead updated." });
  } catch (error) {
    res.status(500).json({ message: "Failed to update lead.", details: error.message });
  }
});

app.post("/api/leads/:id/notes", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { note, nextFollowUp = null } = req.body;
  if (!id || !note) {
    return res.status(400).json({ message: "Valid lead id and note are required." });
  }

  if (useInMemoryStore) {
    const lead = memoryLeads.find((item) => item.id === id);
    if (!lead) {
      return res.status(404).json({ message: "Lead not found." });
    }
    lead.last_note = note.trim();
    lead.next_follow_up = nextFollowUp || null;
    return res.json({ message: "Follow-up saved." });
  }

  try {
    const [result] = await pool.query(
      `UPDATE leads
       SET last_note = ?, next_follow_up = ?
       WHERE id = ?`,
      [note.trim(), nextFollowUp || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Lead not found." });
    }

    res.json({ message: "Follow-up saved." });
  } catch (error) {
    res.status(500).json({ message: "Failed to save follow-up.", details: error.message });
  }
});

async function startServer() {
  try {
    await pool.query("SELECT 1");
    console.log("Connected to MySQL database.");
  } catch (error) {
    useInMemoryStore = true;
    console.warn(`MySQL unavailable. Running in memory mode. Details: ${error.message}`);
  }

  app.listen(port, () => {
    console.log(`Mini CRM backend listening on http://localhost:${port}`);
  });
}

startServer();
