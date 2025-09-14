const fastify = require('fastify')({ logger: true });
const XLSX = require('xlsx');

// Импорт маршрутов
const containersRoutes = require('./routes/containers');
const customersRoutes = require('./routes/customers');
const kassaRoutes = require('./routes/kassa');
const configRoutes = require('./routes/config');
const discountRoutes = require('./routes/discount');
const accessRoutes = require('./routes/access');
const productsRoutes = require('./routes/products');
const statisticsRoutes = require('./routes/statistics');
const usersRoutes = require('./routes/users');
const accessesRoutes = require('./routes/accesses');
const excelRoutes = require('./routes/excel');
const containerDiscountRoutes = require('./routes/container-discount');

// Регистрация плагинов
fastify.register(require('@fastify/cors'), {
  origin: true
});

fastify.register(require('@fastify/multipart'), {
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB
  }
});

const PORT = 9110;

// ==================== GET ROUTES ====================

// Контейнеры
fastify.get('/containers-name', containersRoutes.getContainers);
fastify.get('/get-containers-main', usersRoutes.getContainersMain);

// Клиенты
fastify.get('/musteri-detalli', customersRoutes.getCustomerDetails);
fastify.get('/get-customers', usersRoutes.getCustomers);
fastify.get('/get-users', usersRoutes.getUsers);

// Продукты
fastify.get('/get-products', productsRoutes.getProducts);
fastify.get('/get-all-products', productsRoutes.getAllProducts);
fastify.get('/get-product-stats', productsRoutes.getProductStats);
fastify.get('/get-unique-values', productsRoutes.getUniqueValues);

// Hızlı Ürün Yükleme (Performance Optimized)
fastify.get('/get-all-products-fast', productsRoutes.getAllProductsFast);
fastify.get('/get-all-products-minimal', productsRoutes.getAllProductsMinimal);
fastify.get('/get-products-count', productsRoutes.getProductsCount);
fastify.get('/get-products-stream', productsRoutes.getProductsStream);

// Касса
fastify.get('/get-joined-kassa-payments', kassaRoutes.getJoinedKassaPayments);

// Конфигурация
fastify.get('/config', configRoutes.getConfig);

// Скидки
fastify.get('/discount', discountRoutes.getDiscount);

// Доступ
fastify.get('/access', accessRoutes.getAccess);
fastify.get('/accesses', accessesRoutes.getAccesses);

// Статистика
fastify.get('/api/container-discounts', statisticsRoutes.getContainerDiscounts);

// ==================== POST ROUTES ====================

// Продукты
fastify.post('/save-products', productsRoutes.saveProducts);

// Касса
fastify.post('/update-joined-kassa-payments', kassaRoutes.updateJoinedKassaPayments);

// Скидки
fastify.post('/discount', discountRoutes.createDiscount);
fastify.post('/apply-container-discount', containerDiscountRoutes.applyContainerDiscount);

// Доступ
fastify.post('/access', accessRoutes.createOrUpdateAccess);
fastify.post('/update-access', accessesRoutes.updateAccess);

// Excel
fastify.post('/export-products-excel', excelRoutes.exportProductsExcel);

// ==================== SERVER START ====================

// Запуск сервера
const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`🚀 Fastify server running at http://0.0.0.0:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

module.exports = { fastify, PORT };
