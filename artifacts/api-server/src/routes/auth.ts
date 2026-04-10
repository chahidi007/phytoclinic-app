import { Router, type IRouter } from "express";
import { db, expertsTable, pool } from "@workspace/db";
import crypto from "crypto";

const router: IRouter = Router();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function generateSalt(): string {
  return crypto.randomBytes(16).toString("hex");
}

function generateId(): string {
  return `u-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
}

router.post("/auth/register", async (req, res) => {
  try {
    const { name, phone, password, role, specialty, location } = req.body;
    if (!name || !phone || !password || !role) {
      return res.status(400).json({ error: "الاسم والهاتف وكلمة المرور والدور مطلوبة" });
    }
    const existing = await pool.query("SELECT id FROM users WHERE phone = $1", [phone]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "رقم الهاتف مسجل بالفعل" });
    }
    const salt = generateSalt();
    const passwordHash = `${salt}:${hashPassword(password, salt)}`;
    const id = generateId();
    await pool.query(
      `INSERT INTO users (id, name, role, phone, password_hash, specialty, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, name, role, phone, passwordHash, specialty ?? null, location ?? null]
    );
    // When an expert self-registers, also create an experts table entry
    // using the SAME id so conversations correctly link to this expert.
    if (role === "expert") {
      await db.insert(expertsTable).values({
        id,
        name,
        specialty: specialty ?? "",
        location: location ?? "",
        isActive: true,
      }).onConflictDoNothing();
    }
    res.status(201).json({ id, name, role, phone, specialty, location });
  } catch (err: any) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ error: "رقم الهاتف وكلمة المرور مطلوبان" });
    }
    const result = await pool.query(
      "SELECT id, name, role, phone, password_hash, specialty, location FROM users WHERE phone = $1",
      [phone]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: "رقم الهاتف أو كلمة المرور غير صحيحة" });
    }
    const user = result.rows[0];
    const [salt, hash] = user.password_hash.split(":");
    const inputHash = hashPassword(password, salt);
    if (inputHash !== hash) {
      return res.status(401).json({ error: "رقم الهاتف أو كلمة المرور غير صحيحة" });
    }
    res.json({
      id: user.id,
      name: user.name,
      role: user.role,
      phone: user.phone,
      specialty: user.specialty,
      location: user.location,
    });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.put("/auth/push-token", async (req, res) => {
  try {
    const { userId, token } = req.body;
    if (!userId || !token) return res.status(400).json({ error: "userId والرمز مطلوبان" });
    await pool.query("UPDATE users SET push_token = $1 WHERE id = $2", [token, userId]);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// Get user online status
router.get("/users/:id/status", async (req, res) => {
  try {
    const r = await pool.query("SELECT last_seen FROM users WHERE id = $1", [req.params.id]);
    if (r.rows.length === 0) return res.status(404).json({ error: "المستخدم غير موجود" });
    const lastSeen = r.rows[0].last_seen ? Number(r.rows[0].last_seen) : null;
    const isOnline = lastSeen !== null && Date.now() - lastSeen < 5 * 60 * 1000;
    res.json({ lastSeen, isOnline });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// Heartbeat: update user's last_seen timestamp
router.put("/auth/heartbeat", async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "userId مطلوب" });
    await pool.query("UPDATE users SET last_seen = $1 WHERE id = $2", [Date.now(), userId]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
