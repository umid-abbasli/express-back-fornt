const { queryAsync } = require('../config/database');

// GET /api/container-discounts - Container discount statistics
const getContainerDiscounts = async (request, reply) => {
  try {
    const containers = await queryAsync("SELECT * FROM containers");

    const products = await queryAsync(`
      SELECT konteyner_nomresi, discount 
      FROM products 
      WHERE konteyner_nomresi IS NOT NULL
    `);

    const discountMap = {};
    for (const p of products) {
      const key = (p.konteyner_nomresi || "").trim().toLowerCase();
      const d = parseFloat(p.discount || 0);
      if (!discountMap[key]) discountMap[key] = 0;
      discountMap[key] += d;
    }

    const finalData = containers.map((c) => {
      const containerKey = (c.container_number || "").trim().toLowerCase();
      return {
        id: c.id,
        container_number: c.container_number,
        container_name: c.container_name,
        origin: c.origin,
        yigilan_mebleg: parseFloat(c.yigilan_mebleg || 0),
        expences: parseFloat(c.expences || 0),
        menfeet_usd: parseFloat(c.menfeet_usd || 0),
        endirim: parseFloat(discountMap[containerKey] || 0),
        created_at: c.created_at,
      };
    });

    return finalData;
  } catch (err) {
    console.error("/api/container-discounts xətası:", err);
    reply.code(500).send({ error: "Server xətası!" });
  }
};

module.exports = {
  getContainerDiscounts
};
