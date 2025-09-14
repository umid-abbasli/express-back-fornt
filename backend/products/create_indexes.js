const mysql = require('mysql2');
const fs = require('fs');

// Database connection
const connection = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: ""
});

console.log("🔄 Database index'leri oluşturuluyor...");

// Önce mevcut database'leri kontrol et
connection.query("SHOW DATABASES", (err, results) => {
  if (err) {
    console.error("❌ Database listesi alınamadı:", err.message);
  } else {
    console.log("📊 Mevcut database'ler:", results.map(r => r.Database));
  }
});

// Index'leri oluştur
const indexes = [
  // Products tablosu için index'ler
  "CREATE INDEX IF NOT EXISTS idx_products_customer_name ON products(customer_name)",
  "CREATE INDEX IF NOT EXISTS idx_products_product_code ON products(product_code)",
  "CREATE INDEX IF NOT EXISTS idx_products_date ON products(date)",
  "CREATE INDEX IF NOT EXISTS idx_products_quantity ON products(quantity)",
  "CREATE INDEX IF NOT EXISTS idx_products_price ON products(price)",
  "CREATE INDEX IF NOT EXISTS idx_products_total_price ON products(total_price)",
  "CREATE INDEX IF NOT EXISTS idx_products_payment_status ON products(payment_status)",
  "CREATE INDEX IF NOT EXISTS idx_products_container_number ON products(container_number)",
  "CREATE INDEX IF NOT EXISTS idx_products_customer_date ON products(customer_name, date)",
  "CREATE INDEX IF NOT EXISTS idx_products_code_date ON products(product_code, date)",
  "CREATE INDEX IF NOT EXISTS idx_products_payment_date ON products(payment_status, date)",
  
  // Customers tablosu için index'ler
  "CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name)",
  "CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone)",
  
  // Kassa tablosu için index'ler
  "CREATE INDEX IF NOT EXISTS idx_kassa_customer_id ON kassa_transactions(customer_id)",
  "CREATE INDEX IF NOT EXISTS idx_kassa_date ON kassa_transactions(date)",
  "CREATE INDEX IF NOT EXISTS idx_kassa_type ON kassa_transactions(type)",
  
  // Product payments tablosu için index'ler
  "CREATE INDEX IF NOT EXISTS idx_product_payments_product_id ON product_payments(product_id)",
  "CREATE INDEX IF NOT EXISTS idx_product_payments_date ON product_payments(date)",
  
  // Container tablosu için index'ler
  "CREATE INDEX IF NOT EXISTS idx_containers_number ON containers(container_number)",
  "CREATE INDEX IF NOT EXISTS idx_containers_origin ON containers(origin)",
  "CREATE INDEX IF NOT EXISTS idx_containers_date ON containers(created_at)",
  
  // Access tablosu için index'ler
  "CREATE INDEX IF NOT EXISTS idx_accesses_title ON accesses(title)",
  
  // Users tablosu için index'ler
  "CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)",
  "CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)",
  
  // Discount tablosu için index'ler
  "CREATE INDEX IF NOT EXISTS idx_discounts_customer_id ON discounts(customer_id)",
  "CREATE INDEX IF NOT EXISTS idx_discounts_date ON discounts(date)"
];

async function createIndexes() {
  let successCount = 0;
  let errorCount = 0;
  
  for (let i = 0; i < indexes.length; i++) {
    const indexQuery = indexes[i];
    
    try {
      await new Promise((resolve, reject) => {
        connection.query(indexQuery, (err, results) => {
          if (err) {
            console.error(`❌ Index ${i + 1} hatası:`, err.message);
            errorCount++;
            reject(err);
          } else {
            console.log(`✅ Index ${i + 1} oluşturuldu: ${indexQuery.split(' ')[5]}`);
            successCount++;
            resolve(results);
          }
        });
      });
    } catch (err) {
      // Hata durumunda devam et
      continue;
    }
  }
  
  console.log(`\n🎉 Index oluşturma tamamlandı!`);
  console.log(`✅ Başarılı: ${successCount}`);
  console.log(`❌ Hatalı: ${errorCount}`);
  
  // View'ları oluştur
  await createViews();
  
  connection.end();
}

async function createViews() {
  console.log("\n🔄 View'lar oluşturuluyor...");
  
  const views = [
    `CREATE OR REPLACE VIEW v_products_summary AS
     SELECT 
         customer_name,
         COUNT(*) as total_products,
         SUM(quantity) as total_quantity,
         SUM(total_price) as total_amount,
         AVG(price) as avg_price,
         MIN(date) as first_date,
         MAX(date) as last_date
     FROM products 
     GROUP BY customer_name`,
     
    `CREATE OR REPLACE VIEW v_customer_stats AS
     SELECT 
         c.name as customer_name,
         c.phone,
         COUNT(p.id) as product_count,
         SUM(p.total_price) as total_spent,
         AVG(p.total_price) as avg_order_value,
         MAX(p.date) as last_order_date
     FROM customers c
     LEFT JOIN products p ON c.name = p.customer_name
     GROUP BY c.id, c.name, c.phone`,
     
    `CREATE OR REPLACE VIEW v_monthly_sales AS
     SELECT 
         YEAR(date) as year,
         MONTH(date) as month,
         COUNT(*) as total_orders,
         SUM(quantity) as total_quantity,
         SUM(total_price) as total_revenue,
         AVG(total_price) as avg_order_value
     FROM products 
     GROUP BY YEAR(date), MONTH(date)
     ORDER BY year DESC, month DESC`,
     
    `CREATE OR REPLACE VIEW v_top_products AS
     SELECT 
         product_code,
         customer_name,
         SUM(quantity) as total_quantity,
         SUM(total_price) as total_revenue,
         COUNT(*) as order_count
     FROM products 
     GROUP BY product_code, customer_name
     ORDER BY total_quantity DESC
     LIMIT 100`,
     
    `CREATE OR REPLACE VIEW v_payment_status_report AS
     SELECT 
         payment_status,
         COUNT(*) as count,
         SUM(total_price) as total_amount,
         AVG(total_price) as avg_amount
     FROM products 
     GROUP BY payment_status`
  ];
  
  let viewSuccessCount = 0;
  let viewErrorCount = 0;
  
  for (let i = 0; i < views.length; i++) {
    const viewQuery = views[i];
    
    try {
      await new Promise((resolve, reject) => {
        connection.query(viewQuery, (err, results) => {
          if (err) {
            console.error(`❌ View ${i + 1} hatası:`, err.message);
            viewErrorCount++;
            reject(err);
          } else {
            console.log(`✅ View ${i + 1} oluşturuldu`);
            viewSuccessCount++;
            resolve(results);
          }
        });
      });
    } catch (err) {
      continue;
    }
  }
  
  console.log(`\n🎉 View oluşturma tamamlandı!`);
  console.log(`✅ Başarılı: ${viewSuccessCount}`);
  console.log(`❌ Hatalı: ${viewErrorCount}`);
}

createIndexes().catch(console.error);
