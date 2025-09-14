// customer.js

let selectedCustomer = null; // 🔥 Private dəyişən
let searchTimeout = null; // 🔥 Debounce üçün

export const customers = []; // Müştəri siyahısı

// 🔎 Seçilən müştərini qaytar
export function getSelectedCustomer() {
  return selectedCustomer;
}

// 🎯 Seçilən müştərini təyin et
export function setSelectedCustomer(c) {
  selectedCustomer = c;
}

// 🛒 Müştəriləri backend-dən çək
// export async function fetchCustomers() {
//   try {
//     const res = await fetch(getApiUrl("/musteriler"));
//     const data = await res.json();
//     customers.length = 0;
//     customers.push(...data);
//     console.log("📦 Müştərilər yükləndi:", customers);
//   } catch (err) {
//     console.error("❌ Müştərilər yüklənmədi:", err);
//   }
// }

export async function fetchCustomers(query) {
  try {
    const res = await fetch(getApiUrl(`/customers/search?query=${encodeURIComponent(query)}`));
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${txt}`);
    }

    const data = await res.json();

    customers.length = 0;
    if (Array.isArray(data)) {
      customers.push(...data);
    } else {
      console.warn("⚠️ Backend array əvəzinə başqa tip qaytardı:", data);
    }

    console.log("📦 Müştərilər yükləndi:", customers);
  } catch (err) {
    console.error("❌ Müştərilər yüklənmədi:", err);
    customers.length = 0; // həmişə boş olsun
  }
}



// 📝 Müştəri axtarış və seçim siyahısını göstər
// export function renderSuggestions(searchInput, suggestionBox, updateCustomerUI) {
//   suggestionBox.innerHTML = "";
//   const query = searchInput.value.toLowerCase();

//   const filtered = customers.filter(
//     (c) =>
//       c.istifadeci_adi?.toLowerCase().includes(query) ||
//       c.cari_kodu?.toLowerCase().includes(query)
//   );

//   filtered.forEach((c) => {
//     const li = document.createElement("li");
//     li.textContent = `${c.istifadeci_adi} (${c.cari_kodu})`;
//     li.addEventListener("click", () => {
//       setSelectedCustomer(c); // 🔥 Seçilən müştəri set edilir
//       searchInput.value = c.istifadeci_adi;
//       suggestionBox.innerHTML = "";
//       updateCustomerUI(c);
//       localStorage.setItem("selectedCustomer", JSON.stringify(c)); // 💾 LocalStorage yadda saxlanılır
//     });
//     suggestionBox.appendChild(li);
//   });
// }

export async function renderSuggestions(searchInput, suggestionBox, updateCustomerUI) {
  // Önceki timeout-u təmizlə
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }

  // Yeni timeout yarad - 500ms gözlə
  searchTimeout = setTimeout(async () => {
    suggestionBox.innerHTML = "";
    const query = searchInput.value.trim();
    if (query.length < 2) {
      // Çox az yazılıbsa heç nə göstərmə
      return;
    }

    await fetchCustomers(query);

  customers.forEach((c) => {
    const li = document.createElement("li");
    
    // Создаем HTML с номером клиента и ФИО
    li.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px;">
        <div>
          <div style="font-weight: bold; color: #333;">${c.istifadeci_adi || '–'}</div>
          <div style="font-size: 12px; color: #666; margin-top: 2px;">
            ${c.istifadeci_adi_2 || ''}
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-weight: bold; color: #007bff; font-size: 14px;">${c.cari_kodu || '–'}</div>
          <div style="font-size: 11px; color: #888; margin-top: 2px;">
            ${c.telefon || c.telefon_1 || c.telefon_2 || ''}
          </div>
        </div>
      </div>
    `;
    
    // Добавляем стили для hover эффекта
    li.style.cursor = 'pointer';
    li.style.borderBottom = '1px solid #eee';
    li.addEventListener('mouseenter', () => {
      li.style.backgroundColor = '#f8f9fa';
    });
    li.addEventListener('mouseleave', () => {
      li.style.backgroundColor = 'transparent';
    });
    
    li.addEventListener("click", () => {
      setSelectedCustomer(c);
      searchInput.value = c.istifadeci_adi;
      suggestionBox.innerHTML = "";
      updateCustomerUI(c);
      localStorage.setItem("selectedCustomer", JSON.stringify(c));
    });
    suggestionBox.appendChild(li);
  });
  }, 500); // 500ms debounce
}


// 📦 Müştəriyə aid məhsulları gətir
function getApiUrl(path) {
  const port = localStorage.getItem("apiPort") || "2525";
  return `http://72.60.37.53:${port}${path}`;
}

export async function fetchCustomerProducts(kod) {
  const res = await fetch(getApiUrl(`/customer-products?kod=${kod}`));
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Backend xətası");
  }
  return await res.json();
}

