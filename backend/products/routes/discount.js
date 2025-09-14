const { queryAsync } = require('../config/database');

// GET /discount
const getDiscount = async (request, reply) => {
  const { program_id, program_name } = request.query;

  if (!program_id && !program_name) {
    return reply.code(400).send({ error: "program_id və ya program_name tələb olunur" });
  }

  try {
    let query = `SELECT discount_amount FROM program_discounts 
      WHERE (expires_at IS NULL OR expires_at > NOW())`;
    const params = [];

    if (program_id) {
      query += ` AND program_id = ?`;
      params.push(program_id);
    } else if (program_name) {
      query += ` AND program_name = ?`;
      params.push(program_name);
    }

    query += ` ORDER BY created_at DESC LIMIT 1`;

    const rows = await queryAsync(query, params);
    const discount = rows[0]?.discount_amount || parseFloat(process.env.MAX_DISCOUNT) || 100;

    return { discount };
  } catch (err) {
    console.error("❌ Endirim alına bilmədi:", err);
    reply.code(500).send({ error: "Server xətası" });
  }
};

// POST /discount
const createDiscount = async (request, reply) => {
  console.log("🔄 /discount çağırıldı");
  console.log("🧾 Body:", request.body);

  const { program_id, program_name, discount_amount } = request.body;

  if ((!program_id && !program_name) || discount_amount == null) {
    console.warn("⚠️ Validasiyadan keçmədi");
    return reply.code(400).send({
      error: "program_id və ya program_name və discount_amount tələb olunur",
    });
  }

  try {
    console.log("🧠 INSERT sorğusuna hazırlaşırıq...");
    const result = await queryAsync(
      `INSERT INTO program_discounts (program_id, program_name, discount_amount, created_at)
       VALUES (?, ?, ?, NOW())`,
      [program_id || null, program_name, discount_amount]
    );

    console.log("✅ Uğurla insert edildi, ID:", result.insertId);

    return { success: true, inserted_id: result.insertId };
  } catch (err) {
    console.error("❌ Sorğu xətası:", err);
    reply.code(500).send({ error: "Server xətası baş verdi" });
  }
};

module.exports = {
  getDiscount,
  createDiscount
};
