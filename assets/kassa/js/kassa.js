// kassa.js
import { fetchCustomers, setSelectedCustomer } from "./customer.js";
import { updateCustomerUI } from "./productList.js";
import { loadKassaEmeliyyatlari } from "./transactions.js";
import { fetchNewEvrakNo } from "./helpers.js";
import { setupEventListeners } from "./eventHandlers.js";

// İlk açılışda bəzi şeyləri başladaq
document.addEventListener("DOMContentLoaded", async () => {
  // 1. DOM tam hazır olanda bugünkü datanı çək
  const today = new Date().toISOString().slice(0, 10);
  await loadKassaEmeliyyatlari({ startDate: today, endDate: today });

  // 2. Filtr düyməsi ilə filterləmə bağla
  const filterBtn = document.getElementById("filterBtn");
  if (filterBtn) {
    filterBtn.addEventListener("click", async () => {
      const startDate = document.getElementById("kassaStartDate").value;
      const endDate = document.getElementById("kassaEndDate").value;
      const musteriKodu = document.getElementById("kassaMusteriKodu").value.trim();
      await loadKassaEmeliyyatlari({ startDate, endDate, musteriKodu });
    });
  }
});

window.addEventListener("DOMContentLoaded", async () => {
  await fetchCustomers();
  setupEventListeners();
  

  

  const savedCustomer = localStorage.getItem("selectedCustomer");
  if (savedCustomer) {
    const customer = JSON.parse(savedCustomer);
    setSelectedCustomer(customer); // ✅ Artıq doğru idarə edirik
    document.getElementById("customerSearch").value = customer.istifadeci_adi;
    updateCustomerUI(customer);
  }

  const evrakInput = document.getElementById("evrakNo");
  if (evrakInput) {
    evrakInput.value = await fetchNewEvrakNo();
  }
});
