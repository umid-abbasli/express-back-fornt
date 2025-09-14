const axios = require('axios');

const BASE_URL = 'http://localhost:9110';

async function testEndpoint(endpoint, name) {
  const startTime = Date.now();
  
  try {
    console.log(`\n🔄 Testing ${name}...`);
    
    const response = await axios.get(`${BASE_URL}${endpoint}`, {
      timeout: 30000 // 30 saniye timeout
    });
    
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
    console.log(`✅ ${name} completed in ${loadTime}ms`);
    console.log(`📊 Response size: ${JSON.stringify(response.data).length} bytes`);
    
    if (response.data.products) {
      console.log(`📦 Products count: ${response.data.products.length}`);
    }
    
    if (response.data.count) {
      console.log(`📊 Total count: ${response.data.count}`);
    }
    
    return {
      name,
      loadTime,
      success: true,
      dataSize: JSON.stringify(response.data).length
    };
    
  } catch (error) {
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
    console.log(`❌ ${name} failed in ${loadTime}ms`);
    console.log(`Error: ${error.message}`);
    
    return {
      name,
      loadTime,
      success: false,
      error: error.message
    };
  }
}

async function runPerformanceTest() {
  console.log('🚀 Fastify Products Performance Test');
  console.log('=====================================');
  
  const tests = [
    { endpoint: '/get-products-count', name: 'Products Count' },
    { endpoint: '/get-all-products-minimal', name: 'Minimal Products' },
    { endpoint: '/get-all-products-fast', name: 'Fast Products' },
    { endpoint: '/get-all-products', name: 'All Products (Original)' }
  ];
  
  const results = [];
  
  for (const test of tests) {
    const result = await testEndpoint(test.endpoint, test.name);
    results.push(result);
    
    // Test'ler arası kısa bekleme
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // Sonuçları özetle
  console.log('\n📊 PERFORMANCE SUMMARY');
  console.log('======================');
  
  results.forEach(result => {
    if (result.success) {
      console.log(`✅ ${result.name}: ${result.loadTime}ms (${Math.round(result.dataSize/1024)}KB)`);
    } else {
      console.log(`❌ ${result.name}: FAILED - ${result.error}`);
    }
  });
  
  // En hızlı test'i bul
  const successfulTests = results.filter(r => r.success);
  if (successfulTests.length > 0) {
    const fastest = successfulTests.reduce((min, current) => 
      current.loadTime < min.loadTime ? current : min
    );
    
    console.log(`\n🏆 Fastest: ${fastest.name} (${fastest.loadTime}ms)`);
    
    // Hız karşılaştırması
    const originalTest = results.find(r => r.name === 'All Products (Original)');
    const fastTest = results.find(r => r.name === 'Fast Products');
    
    if (originalTest && fastTest && originalTest.success && fastTest.success) {
      const improvement = ((originalTest.loadTime - fastTest.loadTime) / originalTest.loadTime * 100).toFixed(1);
      console.log(`⚡ Speed improvement: ${improvement}% faster`);
    }
  }
}

// Test'i çalıştır
runPerformanceTest().catch(console.error);
