-- Database Performance Optimization
-- Products tablosu için index'ler

-- 1. Primary key index (zaten var ama kontrol edelim)
-- ALTER TABLE products ADD PRIMARY KEY (id);

-- 2. Müşteri adına göre arama için index (alici kolonu)
CREATE INDEX idx_products_customer_name ON products(alici);

-- 3. Ürün kodu için index (kod kolonu)
CREATE INDEX idx_products_product_code ON products(kod);

-- 4. Tarih sıralama için index (yaradilma_tarixi kolonu)
CREATE INDEX idx_products_date ON products(yaradilma_tarixi);

-- 5. Miktar sıralama için index (qiymet kolonu)
CREATE INDEX idx_products_quantity ON products(qiymet);

-- 6. Fiyat sıralama için index (qiymet kolonu)
CREATE INDEX idx_products_price ON products(qiymet);

-- 7. Toplam fiyat için index (total_qiymet kolonu)
CREATE INDEX idx_products_total_price ON products(total_qiymet);

-- 8. Ödeme durumu için index (odenen kolonu)
CREATE INDEX idx_products_payment_status ON products(odenen);

-- 9. Konteyner numarası için index (konteyner_nomresi kolonu)
CREATE INDEX idx_products_container_number ON products(konteyner_nomresi);

-- 10. Composite index - müşteri + tarih
CREATE INDEX idx_products_customer_date ON products(alici, yaradilma_tarixi);

-- 11. Composite index - ürün kodu + tarih
CREATE INDEX idx_products_code_date ON products(kod, yaradilma_tarixi);

-- 12. Composite index - ödeme durumu + tarih
CREATE INDEX idx_products_payment_date ON products(odenen, yaradilma_tarixi);

-- 13. Text alanları için full-text index (arama için)
-- ALTER TABLE products ADD FULLTEXT(customer_name, product_code, description);

-- 14. Customers tablosu için index'ler (yiwu.sql yapısına göre)
CREATE INDEX idx_customers_istifadeci_adi ON customers(istifadeci_adi);
CREATE INDEX idx_customers_telefon ON customers(telefon);
CREATE INDEX idx_customers_cari_kodu ON customers(cari_kodu);

-- 15. Kassa tablosu için index'ler (yiwu.sql yapısına göre)
CREATE INDEX idx_kassa_musteri_kodu ON kassa_transactions(musteri_kodu);
CREATE INDEX idx_kassa_musteri_adi ON kassa_transactions(musteri_adi);
CREATE INDEX idx_kassa_emeliyyat_tarixi ON kassa_transactions(emeliyyat_tarixi);
CREATE INDEX idx_kassa_grup ON kassa_transactions(grup);

-- 16. Product payments tablosu için index'ler (yiwu.sql yapısına göre)
CREATE INDEX idx_product_payments_product_id ON product_payments(product_id);
CREATE INDEX idx_product_payments_product_kod ON product_payments(product_kod);
CREATE INDEX idx_product_payments_musteri_kodu ON product_payments(musteri_kodu);
CREATE INDEX idx_product_payments_tarix ON product_payments(tarix);

-- 17. Container tablosu için index'ler (yiwu.sql yapısına göre)
CREATE INDEX idx_containers_number ON containers(container_number);
CREATE INDEX idx_containers_origin ON containers(origin);
CREATE INDEX idx_containers_created_at ON containers(created_at);
CREATE INDEX idx_containers_departure_date ON containers(departure_date);

-- 18. Access tablosu için index'ler (yiwu.sql yapısına göre)
-- Access tablosu yapısı farklı, gerekirse eklenebilir

-- 19. Users tablosu için index'ler (yiwu.sql yapısına göre)
-- Users tablosu yiwu.sql'de yok, gerekirse eklenebilir

-- 20. Discount tablosu için index'ler (yiwu.sql yapısına göre)
-- Discount tablosu yiwu.sql'de yok, gerekirse eklenebilir

-- 21. Statistics için optimize edilmiş view'lar
CREATE VIEW v_products_summary AS
SELECT 
    alici as customer_name,
    COUNT(*) as total_products,
    SUM(qiymet) as total_quantity,
    SUM(total_qiymet) as total_amount,
    AVG(qiymet) as avg_price,
    MIN(yaradilma_tarixi) as first_date,
    MAX(yaradilma_tarixi) as last_date
FROM products 
GROUP BY alici;

-- 22. Müşteri bazlı özet view (yiwu.sql yapısına göre)
CREATE VIEW v_customer_stats AS
SELECT 
    c.istifadeci_adi as customer_name,
    c.telefon as phone,
    c.cari_kodu as customer_code,
    COUNT(p.id) as product_count,
    SUM(p.total_qiymet) as total_spent,
    AVG(p.total_qiymet) as avg_order_value,
    MAX(p.yaradilma_tarixi) as last_order_date
FROM customers c
LEFT JOIN products p ON c.istifadeci_adi = p.alici
GROUP BY c.id, c.istifadeci_adi, c.telefon, c.cari_kodu;

-- 23. Aylık satış raporu view
CREATE VIEW v_monthly_sales AS
SELECT 
    YEAR(yaradilma_tarixi) as year,
    MONTH(yaradilma_tarixi) as month,
    COUNT(*) as total_orders,
    SUM(qiymet) as total_quantity,
    SUM(total_qiymet) as total_revenue,
    AVG(total_qiymet) as avg_order_value
FROM products 
GROUP BY YEAR(yaradilma_tarixi), MONTH(yaradilma_tarixi)
ORDER BY year DESC, month DESC;

-- 24. En çok satan ürünler view
CREATE VIEW v_top_products AS
SELECT 
    kod as product_code,
    alici as customer_name,
    SUM(qiymet) as total_quantity,
    SUM(total_qiymet) as total_revenue,
    COUNT(*) as order_count
FROM products 
GROUP BY kod, alici
ORDER BY total_quantity DESC
LIMIT 100;

-- 25. Ödeme durumu raporu view
CREATE VIEW v_payment_status_report AS
SELECT 
    odenen as payment_status,
    COUNT(*) as count,
    SUM(total_qiymet) as total_amount,
    AVG(total_qiymet) as avg_amount
FROM products 
GROUP BY odenen;

-- 26. Konteyner bazlı rapor view
CREATE VIEW v_container_report AS
SELECT 
    konteyner_nomresi as container_number,
    COUNT(*) as product_count,
    SUM(qiymet) as total_quantity,
    SUM(total_qiymet) as total_value,
    MIN(yaradilma_tarixi) as first_date,
    MAX(yaradilma_tarixi) as last_date
FROM products 
WHERE konteyner_nomresi IS NOT NULL
GROUP BY konteyner_nomresi
ORDER BY total_value DESC;

-- 27. Performance monitoring için query
-- Bu sorguları çalıştırarak performansı test edebilirsiniz:

-- SELECT * FROM v_products_summary LIMIT 10;
-- SELECT * FROM v_customer_stats LIMIT 10;
-- SELECT * FROM v_monthly_sales LIMIT 12;
-- SELECT * FROM v_top_products LIMIT 20;
-- SELECT * FROM v_payment_status_report;
-- SELECT * FROM v_container_report LIMIT 10;

-- 28. Index kullanımını kontrol etmek için:
-- SHOW INDEX FROM products;
-- EXPLAIN SELECT * FROM products WHERE customer_name = 'MUSTERI_ADI';
-- EXPLAIN SELECT * FROM products ORDER BY date DESC LIMIT 100;
