// Вспомогательные функции
const { queryAsync } = require('../config/database');

const logAction = async (user_id, action, details) => {
  const query = `
    INSERT INTO logs (user_id, action, details)
    VALUES (?, ?, ?)
  `;
  try {
    await queryAsync(query, [user_id, action, details]);
    console.log("📝 Log yazıldı:", action);
  } catch (err) {
    console.error("❌ Log yazmaq mümkün olmadı:", err);
  }
};

function getBakuDate(jsDate = new Date()) {
  return new Date(jsDate.toLocaleString("en-US", { timeZone: "Asia/Baku" }));
}

async function generateNewFis() {
  const result = await queryAsync(`SELECT fis FROM products WHERE fis LIKE 'gua%' ORDER BY id DESC LIMIT 1`);
  if (!Array.isArray(result) || result.length === 0) return "gua4001";
  const lastNumber = parseInt(result[0].fis.replace("gua", "")) || 4000;
  return `gua${lastNumber + 1}`;
}

async function updateCustomerTotals(customerCode) {
  if (!customerCode) return;

  const [{ toplam_borc = 0, odenen = 0 }] = await queryAsync(
    `SELECT 
       COALESCE(SUM(total_qiymet), 0) AS toplam_borc,
       COALESCE(SUM(odenen), 0) AS odenen
     FROM products
     WHERE kod = ?`,
    [customerCode]
  );

  await queryAsync(
    `UPDATE customers 
     SET toplam_borc = ?, odenen = ?, qaliq = ? 
     WHERE cari_kodu = ?`,
    [toplam_borc, odenen, toplam_borc - odenen, customerCode]
  );
}

function isValidDate(value) {
  return !!value && !isNaN(new Date(value).getTime());
}

// String təmizləyici funksiyalar
function cleanString(val) {
  return typeof val === "string" ? val.trim() : (val ?? "");
}

function cleanNumber(val) {
  if (typeof val === "string") {
    val = val.replace(",", ".").replace(/[^\d.-]/g, "");
  }
  const num = parseFloat(val);
  return isNaN(num) ? 0 : num;
}

module.exports = {
  logAction,
  getBakuDate,
  generateNewFis,
  updateCustomerTotals,
  isValidDate,
  cleanString,
  cleanNumber
};
