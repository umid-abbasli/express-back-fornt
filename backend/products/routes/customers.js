const { queryAsync } = require('../config/database');

// GET /musteri-detalli
const getCustomerDetails = async (request, reply) => {
  const { userCode } = request.query;

  if (!userCode) {
    return reply.code(400).send({ error: "userCode parametri tələb olunur" });
  }

  try {
    const customerResult = await queryAsync(
      "SELECT * FROM customers WHERE cari_kodu = ? LIMIT 1",
      [userCode]
    );

    if (customerResult.length === 0) {
      return reply.code(404).send({ error: "Müştəri tapılmadı" });
    }

    const customer = customerResult[0];
    const productResult = await queryAsync(
      "SELECT * FROM products WHERE kod = ?",
      [userCode]
    );

    return {
      customer,
      products: productResult,
    };
  } catch (err) {
    console.error("❌ /musteri-detalli error:", err);
    reply.code(500).send({ error: "Server xətası", details: err.message });
  }
};

module.exports = {
  getCustomerDetails
};
