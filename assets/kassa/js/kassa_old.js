const doviz_novu = document.getElementById("dovizNovu").value;
const doviz_kursu =
  parseFloat(document.getElementById("dovizKursu").value) || null;
const doviz_mebleg =
  parseFloat(document.getElementById("dovizMebleg").value) || null;
let selectedCustomer = null;
const customers = [];

async function updateCustomerUI(c) {
  const totalDebtEl = document.getElementById("totalDebt");
  const paidEl = document.getElementById("paid");
  const remainingEl = document.getElementById("remaining");
  const depositEl = document.getElementById("deposit");
  const productList = document.getElementById("productList");

  try {
    const res = await fetch("http://72.60.37.53:2525/musteriler");
    const allCustomers = await res.json();
    const latest = allCustomers.find((cus) => cus.cari_kodu === c.cari_kodu);

    if (!latest) {
      toastr.error("❌ Müştəri məlumatı tapılmadı!");
      return;
    }

    totalDebtEl.textContent = parseFloat(latest.toplam_borc || 0).toFixed(2);
    paidEl.textContent = parseFloat(latest.odenen || 0).toFixed(2);
    remainingEl.textContent = parseFloat(latest.qaliq || 0).toFixed(2);
    depositEl.textContent = parseFloat(latest.depozit || 0).toFixed(2);

    console.log("🧾 Yeni depozit:", c.depozit);

    const products = await fetchCustomerProducts(c.cari_kodu);
    productList.innerHTML = "";

    if (!Array.isArray(products)) {
      toastr.warning("❌ Məhsul məlumatları düzgün gəlmədi.");
      return;
    }

    products.forEach((p) => {
      const qiymet = parseFloat(p.qiymet || 0);
      const odenen = parseFloat(p.odenen || 0);
      const kalan = qiymet - odenen;

      productList.innerHTML += `
          <tr data-id="${p.id}" data-kod="${p.kod}" class="clickable-row">
            <td><input type="checkbox" class="productCheckbox" value="${
              p.kod
            }"></td>
            <td>${p.fis || "–"}</td>
            <td>${p.gonderen || "–"}</td>
            <td>${p.mehsul_aciqlamasi || "–"}</td>
            <td>${qiymet.toFixed(2)} ₼</td>
            <td>${odenen.toFixed(2)} ₼</td>
            <td><span style="color:red;">${kalan.toFixed(2)} ₼</span></td>
            <td>
              <div class="payment-input" style="display:none;">
                <input type="number" class="productPaymentInput" placeholder="AZN məbləğ" min="0" />
              </div>
            </td>
            <td>
              <button class="btn btn-sm btn-secondary showHistoryBtn" data-id="${
                p.id
              }">📜</button>
            </td>
          </tr>`;
    });
  } catch (err) {
    console.error("❌ updateCustomerUI xətası:", err);
    toastr.warning("❌ Müştəri məlumatları yüklənə bilmədi!");
  }
}
async function fetchCustomerProducts(kod) {
  const res = await fetch(`http://72.60.37.53:2525/customer-products?kod=${kod}`);
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Backend xətası");
  }
  return await res.json();
}

window.addEventListener("DOMContentLoaded", async () => {
  const searchInput = document.getElementById("customerSearch");
  const suggestionBox = document.getElementById("customerSuggestions");
  const totalDebtEl = document.getElementById("totalDebt");
  const paidEl = document.getElementById("paid");
  remainingEl = document.getElementById("remaining");
  depositEl = document.getElementById("deposit");
  const productList = document.getElementById("productList");

  async function fetchCustomers() {
    try {
      const res = await fetch("http://72.60.37.53:2525/musteriler");
      const data = await res.json();
      customers.length = 0;
      customers.push(...data);
      console.log("📦 Müştərilər yükləndi:", customers);
    } catch (err) {
      console.error("❌ Müştərilər yüklənmədi:", err);
    }
  }

  // Render suggestions
  function renderSuggestions(query = "") {
    suggestionBox.innerHTML = "";
    const filtered = customers.filter(
      (c) =>
        c.istifadeci_adi?.toLowerCase().includes(query) ||
        c.cari_kodu?.toLowerCase().includes(query)
    );
    filtered.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = `${c.istifadeci_adi} (${c.cari_kodu})`;
      li.addEventListener("click", () => {
        selectedCustomer = c;
        searchInput.value = c.istifadeci_adi;
        suggestionBox.innerHTML = "";
        updateCustomerUI(c);
        localStorage.setItem("selectedCustomer", JSON.stringify(c));
      });
      suggestionBox.appendChild(li);
    });
  }

  document.addEventListener("click", (e) => {
    const row = e.target.closest("tr.clickable-row");

    // Əgər klik checkbox-un, input-un, və ya tarixçə düyməsinin üzərindədirsə, heç nə etmə
    if (
      e.target.tagName === "INPUT" ||
      e.target.tagName === "BUTTON" ||
      e.target.classList.contains("productPaymentInput") ||
      e.target.classList.contains("showHistoryBtn")
    ) {
      return;
    }

    if (row) {
      const checkbox = row.querySelector(".productCheckbox");
      if (checkbox) {
        checkbox.checked = !checkbox.checked;

        // Eyni zamanda input div-i göstər/gizlət
        const inputDiv = row.querySelector(".payment-input");
        if (checkbox.checked) {
          inputDiv.style.display = "block";
        } else {
          inputDiv.style.display = "none";
          inputDiv.querySelector("input").value = "";
        }
      }
    }
  });

  document.addEventListener("click", async (e) => {
    if (e.target.classList.contains("showHistoryBtn")) {
      const id = e.target.dataset.id;
      const res = await fetch(
        `http://72.60.37.53:2525/product-payments?id=${id}`
      );
      const data = await res.json();

      let content = data
        .map(
          (p) =>
            `<li>${p.mebleg} ₼ - ${new Date(p.tarix).toLocaleString(
              "az-AZ"
            )}</li>`
        )
        .join("");
      toastr.info(`<ul>${content}</ul>`, "💰 Ödəniş Tarixçəsi", {
        timeOut: 8000,
        extendedTimeOut: 8000,
      });
    }
  });

  // Input focus
  searchInput.addEventListener("focus", async () => {
    await fetchCustomers();
    renderSuggestions();
  });

  // Input typing
  searchInput.addEventListener("input", (e) => {
    renderSuggestions(e.target.value.toLowerCase());
  });

  // Click outside suggestion box
  document.addEventListener("click", (e) => {
    if (!suggestionBox.contains(e.target) && e.target !== searchInput) {
      suggestionBox.innerHTML = "";
    }
  });

  document.getElementById("exportPayments").addEventListener("click", () => {
    window.open("http://72.60.37.53:2525/export/product-payments", "_blank");
  });
  document
    .getElementById("exportTransactions")
    .addEventListener("click", () => {
      window.open("http://72.60.37.53:2525/export/kassa-transactions", "_blank");
    });

  document.addEventListener("change", (e) => {
    if (e.target.classList.contains("productCheckbox")) {
      const parentTr = e.target.closest("tr");
      const inputDiv = parentTr.querySelector(".payment-input");
      if (e.target.checked) {
        inputDiv.style.display = "block";
      } else {
        inputDiv.style.display = "none";
        inputDiv.querySelector("input").value = "";
      }
    }
  });

  // Load saved customer
  const savedCustomer = localStorage.getItem("selectedCustomer");
  if (savedCustomer) {
    const customer = JSON.parse(savedCustomer);
    selectedCustomer = customer;
    searchInput.value = customer.istifadeci_adi;
    updateCustomerUI(customer);
  }

  renderSuggestions();
});

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("customerSearch");
  const suggestionBox = document.getElementById("customerSuggestions");

  async function fetchCustomers() {
    try {
      const res = await fetch("http://72.60.37.53:2525/musteriler");
      const data = await res.json();
      customers.length = 0;
      customers.push(...data);
      console.log("📦 Müştərilər yükləndi:", customers);
    } catch (err) {
      console.error("❌ Müştərilər yüklənmədi:", err);
    }
  }

  function renderSuggestions(query = "") {
    suggestionBox.innerHTML = "";
    const filtered = customers.filter(
      (c) =>
        c.istifadeci_adi?.toLowerCase().includes(query) ||
        c.cari_kodu?.toLowerCase().includes(query)
    );
    filtered.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = `${c.istifadeci_adi} (${c.cari_kodu})`;
      li.addEventListener("click", () => {
        selectedCustomer = c;
        searchInput.value = c.istifadeci_adi;
        suggestionBox.innerHTML = "";
        updateCustomerUI(c);

        localStorage.setItem("selectedCustomer", JSON.stringify(c));
      });

      suggestionBox.appendChild(li);
    });
  }

  async function fetchCustomerProducts(kod) {
    const res = await fetch(
      `http://72.60.37.53:2525/customer-products?kod=${kod}`
    );
    return await res.json();
  }

  async function updateCustomerUI(c) {
    const totalDebtEl = document.getElementById("totalDebt");
    const paidEl = document.getElementById("paid");
    const remainingEl = document.getElementById("remaining");
    const depositEl = document.getElementById("deposit");
    const productList = document.getElementById("productList");

    try {
      // 🧠 Always get fresh customer from backend
      const res = await fetch("http://72.60.37.53:2525/musteriler");
      const allCustomers = await res.json();
      const latest = allCustomers.find((cus) => cus.cari_kodu === c.cari_kodu);

      if (!latest) {
        toastr.error("❌ Müştəri məlumatı tapılmadı!");
        return;
      }

      // ✅ Rəqəmləri formatla və UI-yə yaz
      totalDebtEl.textContent = parseFloat(latest.toplam_borc || 0).toFixed(2);
      paidEl.textContent = parseFloat(latest.odenen || 0).toFixed(2);
      remainingEl.textContent = parseFloat(latest.qaliq || 0).toFixed(2);
      depositEl.textContent = parseFloat(latest.depozit || 0).toFixed(2);

      // 🛒 Məhsulları gətir
      const products = await fetchCustomerProducts(latest.cari_kodu);
      productList.innerHTML = "";

      if (!Array.isArray(products)) {
        toastr.warning("⚠️ Məhsul məlumatları düzgün gəlmədi.");
        return;
      }

      products.forEach((p) => {
        const qiymet = parseFloat(p.qiymet || 0);
        const odenen = parseFloat(p.odenen || 0);
        const qaliq = qiymet - odenen;

        productList.innerHTML += `
          <tr data-id="${p.id}" data-kod="${p.kod}">
            <td><input type="checkbox" class="productCheckbox" value="${
              p.kod
            }"></td>
            <td>${p.fis || "–"}</td>
            <td>${p.gonderen || "–"}</td>
            <td>${p.mehsul_aciqlamasi || "–"}</td>
            <td>${qiymet.toFixed(2)} ₼</td>
            <td>${odenen.toFixed(2)} ₼</td>
            <td><span style="color:red;">${qaliq.toFixed(2)} ₼</span></td>
            <td>
              <div class="payment-input" style="display:none;">
                <input type="number" class="productPaymentInput" placeholder="AZN məbləğ" min="0" />
              </div>
            </td>
            <td>
              <button class="btn btn-sm btn-secondary showHistoryBtn" data-id="${
                p.id
              }">📜</button>
            </td>
          </tr>`;
      });
    } catch (err) {
      console.error("❌ updateCustomerUI xətası:", err);
      toastr.error("😓 Müştəri məlumatı yüklənə bilmədi!");
    }
  }

  searchInput.addEventListener("focus", async () => {
    await fetchCustomers();
    renderSuggestions();
  });

  searchInput.addEventListener("input", (e) => {
    renderSuggestions(e.target.value.toLowerCase());
  });

  document.addEventListener("click", (e) => {
    if (!suggestionBox.contains(e.target) && e.target !== searchInput) {
      suggestionBox.innerHTML = "";
    }
  });
});

async function fetchCustomers() {
  try {
    const res = await fetch("http://72.60.37.53:2525/musteriler");
    const data = await res.json();
    customers.length = 0;
    customers.push(...data);
    console.log("📦 Müştərilər yükləndi:", customers);
  } catch (err) {
    console.error("❌ Müştərilər yüklənmədi:", err);
  }
}

async function loadKassaEmeliyyatlari() {
  try {
    const res = await fetch("http://72.60.37.53:2525/kassa-emeliyyatlari");
    const data = await res.json();

    const tbody = document.getElementById("transactionsList");

    tbody.innerHTML = "";

    data.forEach((item) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${item.musteri_kodu}</td>
        <td>${item.negd} ₼</td>
        <td>${item.kart} ₼</td>
        <td>${item.bank} ₼</td>
        <td>${item.depozit} ₼</td>
        <td><strong>${item.mebleg} ₼</strong></td>
        <td>${item.doviz_novu || "—"}</td>
        <td>${new Date(item.emeliyyat_tarixi).toLocaleString("az-AZ")}</td>
        <td>
          <button class="btn btn-sm btn-outline-primary print-receipt" data-evrak="${
            item.evrak_no
          }">
            🧾 Qəbz
          </button>
        </td>
      `;

      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error("❌ Əməliyyatlar yüklənmədi:", err);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadKassaEmeliyyatlari(); // yüklənən kimi çağır
});

document.addEventListener("click", async (e) => {
  const btn = e.target.closest(".customer_contact_modal"); // Yalnız bu classa sahib elementi tap

  if (btn) {
    const kod = btn.getAttribute("data-kod");
    if (!kod) return alert("❌ Müştəri kodu tapılmadı!");

    try {
      const res = await fetch(`http://72.60.37.53:2525/musteri-elaqe?kod=${kod}`);
      const data = await res.json();

      document.getElementById("contactName").textContent =
        data.istifadeci_adi || "–";
      document.getElementById("contactPhone").textContent = data.telefon || "–";
      document.getElementById("contactPhone1").textContent =
        data.telefon_1 || "–";
      document.getElementById("contactPhone2").textContent =
        data.telefon_2 || "–";
      document.getElementById("contactHome").textContent =
        data.ev_telefonu || "–";

      document.getElementById("contactModal").style.display = "block";
    } catch (err) {
      console.error("❌ Əlaqə məlumatı tapılmadı:", err);
      alert("Müştəri əlaqə məlumatı tapılmadı!");
    }
  }
});


document.addEventListener("click", async (e) => {
  if (e.target.classList.contains("print-receipt")) {
    const evrakNo = e.target.dataset.evrak;

    try {
      const res = await fetch(`http://72.60.37.53:2525/qebz?evrak=${evrakNo}`);
      if (!res.ok) throw new Error("Serverdən cavab alınmadı");

      const data = await res.json();
      const { operation, products } = data;

      if (!products || products.length === 0) {
        return toastr.warning("Qəbz üçün məhsul tapılmadı.");
      }

      const tarix = new Date(operation.emeliyyat_tarixi).toLocaleString("az-AZ");
      const musteri = operation.musteri_kodu || "Müştəri";
      const evrak_no = operation.evrak_no || "-";

      let total = 0;
      let itemsHtml = "";

      products.forEach((item) => {
        const mehsul = item.mehsul_aciqlamasi || `Məhsul ID: ${item.product_id}`;
        const mebleg = parseFloat(item.mebleg || 0).toFixed(2);
        total += parseFloat(mebleg);
        itemsHtml += `
          <tr>
            <td style="text-align: left;">1x ${mehsul}</td>
            <td style="text-align: right;">₼ ${mebleg}</td>
          </tr>
        `;
      });

      const negd = parseFloat(operation.negd || 0);
      const qaliq = negd - total;

      const receiptHtml = `
  <div style="font-family: 'Segoe UI Variable Display Semilight', 'Segoe UI', Tahoma, sans-serif; max-width: 400px; margin: auto; padding: 20px; border: 1px dashed #000;">
    <h2 style="font-family: 'Segoe UI Variable Display Semilight';text-align: center; border-top: 2px dashed #000; border-bottom: 2px dashed #000; padding: 10px 0;">🧾 ÖDƏNİŞ QƏBZI</h2>

    <p><strong>Müştəri:</strong> ${musteri}</p>
    <p><strong>Tarix:</strong> ${tarix}</p>
    <p><strong>Evrak №:</strong> ${evrak_no}</p>

    <table style="width: 100%; margin-top: 20px; font-size: 18x;">
      ${itemsHtml}
    </table>

    <hr style="border-top: 2px dashed #000; margin: 20px 0;" />

    <table style="width: 100%; font-size: 18px;">
      <tr>
        <td><strong style="font-family: 'Segoe UI Variable Display Semilight';">Ümumi məbləğ:</strong></td>
        <td style="text-align: right;"><strong>₼ ${total.toFixed(2)}</strong></td>
      </tr>
      <tr>
        <td><strong style="font-family: 'Segoe UI Variable Display Semilight'">Nağd ödəniş:</strong></td>
        <td style="text-align: right;">₼ ${negd.toFixed(2)}</td>
      </tr>
      <tr>
        <td><strong style="font-family: 'Segoe UI Variable Display Semilight'">Qalıq:</strong></td>
        <td style="text-align: right;">₼ ${qaliq.toFixed(2)}</td>
      </tr>
    </table>

    <hr style="border-top: 2px dashed #000; margin: 20px 0;" />

    <h3 style="text-align: center;font-family: 'Segoe UI Variable Display Semilight'">TƏŞƏKKÜR EDİRİK</h3>

    <div style="margin-top: 20px; text-align: center;">
      <img src="https://barcode.tec-it.com/barcode.ashx?data=${evrak_no}&code=Code128&translate-esc=true" alt="Barkod" />
    </div>
  </div>
`;

      const htmlDoc = `
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Qəbz</title>
          </head>
          <body>${receiptHtml}</body>
        </html>
      `;

      const blob = new Blob([htmlDoc], { type: "application/msword" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `qebz_${Date.now()}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toastr.success("📥 Qəbz yaradıldı və yükləndi!");
    } catch (err) {
      console.error("❌ Qəbz yaradılmadı:", err);
      toastr.error("Qəbz məlumatı alına bilmədi!");
    }
  }
});






document.getElementById("closeModal").addEventListener("click", () => {
  document.getElementById("contactModal").style.display = "none";
});
document.getElementById("depositPayment").addEventListener("input", () => {
  const depozitVal =
    parseFloat(document.getElementById("depositPayment").value) || 0;
  const depozitLimit =
    parseFloat(document.getElementById("deposit")?.textContent || "0") || 0;
  const input = document.getElementById("depositPayment");
  const warning = document.getElementById("depozitWarning");

  if (depozitVal > depozitLimit) {
    input.style.borderColor = "red";
    warning.style.display = "inline"; // göstərin
  } else {
    input.style.borderColor = "";
    warning.style.display = "none"; // gizlədin
  }
});

const totalInput = () => {
  const cash = parseFloat(document.getElementById("cash").value) || 0;
  const card = parseFloat(document.getElementById("card").value) || 0;
  const bank = parseFloat(document.getElementById("bank").value) || 0;
  const depozit =
    parseFloat(document.getElementById("depositPayment").value) || 0;

  const qaliq =
    parseFloat(document.getElementById("remaining").textContent) || 0; // ⬅️ HƏLL

  const total = cash + card + bank + depozit;
  if (total > qaliq) {
    alert("⚠️ Ödəniş məbləği qalıq borcdan çoxdur!");
  }
};

// Dinamik yoxlamanı input-lara əlavə et
["cash", "card", "bank", "depositPayment"].forEach((id) => {
  document.getElementById(id).addEventListener("input", totalInput);
});

document.getElementById("dateFilter").addEventListener("change", async (e) => {
  const date = e.target.value;
  const res = await fetch("http://72.60.37.53:2525/kassa-emeliyyatlar");
  const data = await res.json();

  const filtered = data.filter((tx) => tx.emeliyyat_tarixi.startsWith(date));
  const table = document.getElementById("transactionsList");
  table.innerHTML = "";

  filtered.forEach((tx) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${tx.musteri_kodu}</td>
      <td>${parseFloat(tx.negd || 0).toFixed(2)} ₼</td>
      <td>${parseFloat(tx.kart || 0).toFixed(2)} ₼</td>
      <td>${parseFloat(tx.bank || 0).toFixed(2)} ₼</td>
      <td>${parseFloat(tx.depozit || 0).toFixed(2)} ₼</td>
      <td><strong>${parseFloat(tx.mebleg || 0).toFixed(2)} ₼</strong></td>
      <td>${new Date(tx.emeliyyat_tarixi).toLocaleString("az-AZ")}</td>
    `;
    table.appendChild(row);
  });
});

async function fetchNewEvrakNo() {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `EVR-${dateStr}-${rand}`;
}

document.addEventListener("DOMContentLoaded", async () => {
  const evrakInput = document.getElementById("evrakNo");
  if (evrakInput) {
    evrakInput.value = await fetchNewEvrakNo();
  }
});

// Grup dəyişikliyini dinlə
const grupSelect = document.getElementById("odenis_qrup");
grupSelect.addEventListener("change", (e) => {
  const val = e.target.value;
  document.querySelector(".depozit").style.display =
    val === "DEPOZIT" ? "block" : "none";
  document.querySelector(".odenis").style.display =
    val === "DEPOZIT" ? "none" : "block";
  console.log("🔥 Grup dəyəri:", val);
});

// PEREVOD - Ödəniş əməliyyati

// Yeni qəbz PDF faylı yaratmaq funksiyası
// Bu versiyada element DOM-a görünən kimi daxil edilir və sonra PDF yaradilaraq linkə verilir
function calculateEndirim() {
  const cash = parseFloat(document.getElementById("cash").value) || 0;
  const card = parseFloat(document.getElementById("card").value) || 0;
  const bank = parseFloat(document.getElementById("bank").value) || 0;
  const depozit = parseFloat(document.getElementById("depositPayment").value) || 0;
  const kurs = parseFloat(document.getElementById("dovizKursu").value) || 0;
  const dovizMebleg = parseFloat(document.getElementById("dovizMebleg").value) || 0;
  const dovizAZN = kurs * dovizMebleg;

  const totalOdenis = cash + card + bank + depozit;
  const endirim = Math.max(dovizAZN - totalOdenis, 0); // Mənfi olmasın

  document.getElementById("endirim").value = endirim.toFixed(2);
}
["cash", "card", "bank", "depositPayment", "dovizKursu", "dovizMebleg"].forEach((id) => {
  document.getElementById(id).addEventListener("input", calculateEndirim);
});

document.getElementById("savePayment").addEventListener("click", async () => {
  const grup = document.getElementById("odenis_qrup").value;
  const cash = parseFloat(document.getElementById("cash").value) || 0;
  const card = parseFloat(document.getElementById("card").value) || 0;
  const bank = parseFloat(document.getElementById("bank").value) || 0;
  const depozit = parseFloat(document.getElementById("depositPayment").value) || 0;
  const endirim = parseFloat(document.getElementById("endirim").value) || 0;


  const kurs = parseFloat(document.getElementById("dovizKursu").value) || 1;
  const dovizMebleg = parseFloat(document.getElementById("dovizMebleg").value) || 0;
  const dovizAZN = kurs * dovizMebleg;

  const total = cash + card + bank + depozit;
  const musteri_kodu = selectedCustomer?.cari_kodu;
  const evrak_no = document.getElementById("evrakNo").value;

  if (!musteri_kodu) return toastr.warning("⚠️ Müştəri seçilməyib!");

  const selectedProducts = document.querySelectorAll(".productCheckbox:checked");
  let productPayments = [];

  selectedProducts.forEach((cb) => {
    const parent = cb.closest("tr");
    const input = parent.querySelector(".productPaymentInput");
    const mebleg = parseFloat(input?.value || 0);
    const product_id = parseInt(parent.getAttribute("data-id"));
    if (mebleg > 0) {
      productPayments.push({ product_id, mebleg });
    }
    input.value = "";
  });

  const productTotal = productPayments.reduce((acc, cur) => acc + cur.mebleg, 0);
  if (productPayments.length > 0 && Math.abs(productTotal - dovizAZN) > 0.01) {
    return toastr.warning(`⚠️ Məhsullara yazılan məbləğ (${productTotal} AZN), döviz məbləğinə uyğun gəlmir (${dovizAZN} AZN)!`);
  }

  const body = {
    musteri_kodu,
    kassa_adi: document.getElementById("kassaSelect").value,
    emeliyyati_eden: "Admin",
    emeliyyat_tarixi: new Date().toISOString(),
    mebleg: total,
    negd: cash,
    kart: card,
    bank,
    depozit,
    endirim,
    qeyd: document.getElementById("qeyd").value,
    doviz_novu: document.getElementById("dovizNovu").value,
    doviz_kursu: kurs,
    doviz_mebleg: dovizMebleg,
    evrak_no,
    grup,
    productPayments,
  };

  try {
    const res = await fetch("http://72.60.37.53:2525/kassa-emeliyyati", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const result = await res.json();
      return toastr.warning("❌ Xəta: " + (result.error || "Bilinməyən xəta"));
    }

    toastr.success("✅ Ödəniş yadda saxlanıldı!");
    loadKassaEmeliyyatlari();
  } catch (err) {
    console.error("❌ Fetch xətası:", err);
    toastr.warning("Server ilə əlaqə mümkün olmadı!");
  }
});



// DEPOZIT - Depozit əlavəsi

document.getElementById("submitDepozit").addEventListener("click", async () => {
  const depozit_cash =
    parseFloat(document.getElementById("depozit_cash").value) || 0;
  const musteri_kodu = selectedCustomer?.cari_kodu;
  if (!musteri_kodu) return toastr.warning("⚠️ Müştəri seçilməyib!");

  const body = {
    musteri_kodu,
    kassa_adi: document.getElementById("kassaSelect").value,
    emeliyyati_eden: "Admin",
    emeliyyat_tarixi: new Date().toISOString(),
    mebleg: depozit_cash,
    negd: depozit_cash,
    kart: 0,
    bank: 0,
    depozit: depozit_cash,
    qeyd: document.getElementById("qeyd").value,
    doviz_novu: document.getElementById("dovizNovu").value,
    doviz_kursu:
      parseFloat(document.getElementById("dovizKursu").value) || null,
    doviz_mebleg:
      parseFloat(document.getElementById("dovizMebleg").value) || null,
    evrak_no: document.getElementById("evrakNo").value,
    grup: "DEPOZIT",
  };

  try {
    const res = await fetch("http://72.60.37.53:2525/kassa-emeliyyati", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const result = await res.json();
      return toastr.warning("❌ Xəta: " + (result.error || "Bilinməyən xəta"));
    }

    toastr.success("✅ Depozit əlavə edildi!");
    loadKassaEmeliyyatlari();

    const freshRes = await fetch(`http://72.60.37.53:2525/musteriler`);
    const freshCustomers = await freshRes.json();
    const latest = freshCustomers.find(
      (c) => c.cari_kodu === selectedCustomer.cari_kodu
    );

    if (latest) {
      selectedCustomer = latest;
      localStorage.setItem("selectedCustomer", JSON.stringify(latest));
      updateCustomerUI(latest);
    }

    document.getElementById("depozit_cash").value = "";
    document.getElementById("qeyd").value = "";

    setTimeout(() => location.reload(c), 1500);
  } catch (err) {
    console.error("❌ Fetch xətası:", err);
    toastr.warning("Server ilə əlaqə mümkün olmadı!");
  }
});

function syncMeblegWithDoviz() {
  const doviz_novu = document.getElementById("dovizNovu").value;
  const kurs = parseFloat(document.getElementById("dovizKursu").value);
  const miqdar = parseFloat(document.getElementById("dovizMebleg").value);

  const cashInput = document.getElementById("cash");
  const cardInput = document.getElementById("card");
  const bankInput = document.getElementById("bank");
  const depozitInput = document.getElementById("depositPayment");

  if (doviz_novu && kurs && miqdar) {
    const totalAZN = kurs * miqdar;

    cashInput.value = totalAZN.toFixed(2);
    cardInput.value = "";
    bankInput.value = "";
    depozitInput.value = "";

    const qaliq =
      parseFloat(document.getElementById("remaining").textContent) || 0;
    if (totalAZN > qaliq) {
      toastr.warning(
        `⚠️ Dövizlə çevrilmiş məbləğ (${totalAZN} AZN), qalıq borcdan çoxdur (${qaliq} AZN)!`
      );
    }
  }
}
["dovizNovu", "dovizKursu", "dovizMebleg"].forEach((id) => {
  document.getElementById(id).addEventListener("input", syncMeblegWithDoviz);
});
