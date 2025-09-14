const { queryAsync } = require('../config/database');

// GET /get-customers - Get all customers
const getCustomers = async (request, reply) => {
  const sql = "SELECT * FROM customers";
  try {
    const results = await queryAsync(sql);
    return { customers: results };
  } catch (err) {
    console.error("❌ Customers yüklənə bilmədi:", err);
    reply.code(500).send({ error: "Müştərilər yüklənə bilmədi!" });
  }
};

// GET /get-users - Get all users (same as customers)
const getUsers = async (request, reply) => {
  const sql = "SELECT * FROM customers";
  try {
    const results = await queryAsync(sql);
    return results;
  } catch (err) {
    console.error("❌ Users yüklənə bilmədi:", err);
    reply.code(500).send({ error: "Database query failed" });
  }
};

// GET /get-containers-main - Get all containers
const getContainersMain = async (request, reply) => {
  const sql = "SELECT * FROM containers";
  try {
    const results = await queryAsync(sql);
    return results;
  } catch (err) {
    console.error("❌ Containers yüklənə bilmədi:", err);
    reply.code(500).send({ error: "Konteynerlər yüklənə bilmədi!" });
  }
};

module.exports = {
  getCustomers,
  getUsers,
  getContainersMain
};
