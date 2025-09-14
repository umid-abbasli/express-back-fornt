async function sendDataToServer(data, endpoint) {
  try {
    const response = await fetch(`http://72.60.37.53:9110/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data), // burada { customers: [...] } olmalıdır
    });
    const result = await response.json();
    if (!response.ok) {
      console.error("❌ Server error:", result);
    } else {
      console.log("✅ Server cavabı:", result);
    }
    return result;
  } catch (error) {
    console.error("❌ sendDataToServer error:", error);
  }
}

let allCustomers = [];
let editedRows = new Set();
async function fetchAllCustomers() {
  const response = await fetch("http://72.60.37.53:9110/get-customers");
  const result = await response.json();
  allCustomers = result.customers || [];
  console.log(allCustomers);
}
fetchAllCustomers();

// Stil əlavə edirik: bütün td və th-lara padding və text-align center
const style = document.createElement("style");
style.textContent = `
  .horizon-light .htCore td,
  .horizon-light .htCore th {
    padding: 4px;
    text-align: center;
    background-color: #ffffff;
    color: #333333;
    border: 1px solid #ddd;
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    font-size: 14px;
  }
  .horizon-light .htCore tr:nth-child(even) td {
    background-color: #f9f9f9;
  }
  .horizon-light .wtHolder {
    background-color: #f5f5f5;
  }
`;
document.head.appendChild(style);

// Qlobal deleteUser funksiyası
async function deleteUser(hotInstance, rowIndex) {
  const userId = hotInstance.getDataAtCell(rowIndex, 0);
  if (!userId) return;
  try {
    const response = await fetch(
      `http://72.60.37.53:9110/delete-user?id=${encodeURIComponent(userId)}`,
      {
        method: "DELETE",
      }
    );
    const result = await response.json();
    if (result.message) {
      // Sətiri cədvəldən silirik. Əgər alter metodu dəstəklənirsə:
      if (typeof hotInstance.alter === "function") {
        hotInstance.alter("remove_row", rowIndex, 1);
      } else {
        // Alternativ: data array-dən çıxarıb cədvəli yenidən yükləyirik
        let currentData = hotInstance.getData();
        currentData.splice(rowIndex, 1);
        hotInstance.loadData(currentData);
      }
    } else {
      console.error("Silinmə zamanı xəta:", result.error);
    }
  } catch (error) {
    console.error("Xəta delete-user endpoint çağırarkən:", error);
  }
}

// Modal yaratmaq üçün funksiya
function showDeleteModal(hotInstance, rowIndex) {
  // Modal overlay elementi
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";

  // Modal content elementi
  const modal = document.createElement("div");
  modal.className = "modal-content";

  // Mesaj
  const message = document.createElement("p");
  message.textContent = "Müştərini silmək istəyirsiniz?";
  modal.appendChild(message);

  // Buttonlar
  const btnContainer = document.createElement("div");
  btnContainer.className = "modal-buttons";

  const yesBtn = document.createElement("button");
  yesBtn.textContent = "Bəli";
  yesBtn.addEventListener("click", async function () {
    await deleteUser(hotInstance, rowIndex);
    document.body.removeChild(overlay);
  });

  const noBtn = document.createElement("button");
  noBtn.textContent = "Xeyr";
  noBtn.addEventListener("click", function () {
    document.body.removeChild(overlay);
  });

  btnContainer.appendChild(yesBtn);
  btnContainer.appendChild(noBtn);
  modal.appendChild(btnContainer);

  overlay.appendChild(modal);
  document.body.appendChild(overlay);
}

async function fetchUsers() {
  try {
    const response = await fetch("http://72.60.37.53:9110/get-customers");
    if (!response.ok) throw new Error("İstifadəçiləri yükləmək mümkün olmadı");
    const result = await response.json();
    return result;
  } catch (error) {
    console.error("Xəta fetchUsers:", error);
    return [];
  }
}

// Qlobal dəyişənlər
let hot;

// Tarixi parse və format edən funksiyalar
const parseDate = (val) => {
  if (!val || val === "" || val === "Invalid Date") return null;
  const d = new Date(val);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace("T", " ");
};

const formatDate = (date) => {
  try {
    if (!date || date === "0000-00-00 00:00:00") return "";
    return new Date(date).toLocaleDateString("az-AZ");
  } catch {
    return "";
  }
};
async function fetchAllCustomers(limit = 100) {
  const response = await fetch(
    `http://72.60.37.53:9110/get-customers?limit=${limit}`
  );
  const result = await response.json();
  allCustomers = result.customers || [];
  console.log(allCustomers);
  // Burada cədvəli yenidən qur (əgər lazımdırsa)
}

// document.addEventListener("DOMContentLoaded", function () {
//   const limit =
//     parseInt(document.getElementById("customerLimitInput").value, 10) || 100;
//   createUsersHandsontable(limit);

//   // "Yenilə" düyməsinə klik edəndə:
//   document
//     .getElementById("refreshCustomersBtn")
//     .addEventListener("click", function () {
//       const limit =
//         parseInt(document.getElementById("customerLimitInput").value, 10) ||
//         100;
//       createUsersHandsontable(limit);
//     });
// });

// document
//   .getElementById("filterByDateBtn")
//   .addEventListener("click", function () {
//     const limit =
//       parseInt(document.getElementById("customerLimitInput").value, 10) || 100;
//     const startDate = document.getElementById("startDate").value;
//     const endDate = document.getElementById("endDate").value;

//     createUsersHandsontable(limit, startDate, endDate);
//   });

// Müştərilər üçün Handsontable yarat
async function createUsersHandsontable(
  limit = 100,
  startDate = "",
  endDate = ""
) {
  destroyHotTable();
  let url = `http://72.60.37.53:9110/get-customers?limit=${limit}`;
  if (startDate) url += `&startDate=${encodeURIComponent(startDate)}`;
  if (endDate) url += `&endDate=${encodeURIComponent(endDate)}`;

  const response = await fetch(url);
  const result = await response.json();
  const users = result.customers || [];
  const emptyRow = new Array(21).fill("");

  const data = users.map((user) => [
    user.id || "",
    user.cari_kodu || "",
    user.istifadeci_adi || "",
    user.istifadeci_adi_2 || "",
    user.toplam_borc || 0,
    user.odenen || 0,
    user.qaliq || 0,
    user.numayende || "",
    user.telefon || "",
    user.telefon_1 || "",
    user.telefon_2 || "",
    user.ev_telefonu || "",
    user.anbar || "",
    user.qebul_eden || "",
    user.ozel_kodu_1 || "",
    user.ozel_kodu_2 || "",
    "", // 📦 Məhsullar düyməsi üçün boşluq
    user.depozit || 0,
    user.aktiv || 0,
    formatDate(user.yaranma_tarixi),
    formatDate(user.son_islem_tarihi),
  ]);

  data.unshift(emptyRow);

  const container = document.querySelector(".user_producs_table");
  if (!container) {
    console.error("❌ Container tapılmadı!");
    return;
  }

  hot = new Handsontable(container, {
    data: data,
    height: 500,
    rowHeaders: true,
    colHeaders: [
      "ID",
      "Cari Kodu",
      "Adı",
      "Adı 2",
      "Toplam Borc",
      "Ödənən",
      "Qalıq",
      "Nümayəndə",
      "Telefon",
      "Telefon 1",
      "Telefon 2",
      "Ev Tel",
      "Anbar",
      "Qəbul edən",
      "Özel Kod 1",
      "Özel Kod 2",
      "📦 Məhsullar",
      "Depozit",
      "Aktiv",
      "Yaranma Tarixi",
      "Son İşləm Tarixi",
    ],
    columns: Array.from({ length: 21 }, (_, i) => {
      if (i === 16) {
        return {
          renderer: function (
            instance,
            td,
            row,
            col,
            prop,
            value,
            cellProperties
          ) {
            td.innerHTML = `<button class="open-products-btn" data-row="${row}">📦 Məhsullar</button>`;
            td.style.textAlign = "center";
            td.style.cursor = "pointer";
            return td;
          },
        };
      }
      return { data: i };
    }),
    stretchH: "all",
    autoColumnSize: true,
    contextMenu: true,
    filters: true,
    dropdownMenu: true,
    manualRowResize: true,
    manualColumnResize: true,
    licenseKey: "non-commercial-and-evaluation",
  });
  hot.addHook("afterChange", function (changes, source) {
    if (source === "loadData" || !changes) return; // data yüklənəndə ignore
    changes.forEach(([row, prop, oldValue, newValue]) => {
      if (oldValue !== newValue) {
        editedRows.add(row);
      }
    });
  });
  // 📦 Məhsullar düyməsi üçün event delegation
  container.addEventListener("click", function (e) {
    if (e.target && e.target.classList.contains("open-products-btn")) {
      const rowIndex = parseInt(e.target.dataset.row);
      const customerData = hot.getDataAtRow(rowIndex);
      const cariKodu = customerData[1];
      if (cariKodu) loadUserProducts(cariKodu);
    }
  });

  // Yadda saxla düyməsi
  document
    .getElementById("save_btn_users")
    .addEventListener("click", async function () {
      const tableData = hot.getData();
      const allRows = [];

      // editedRows içində olan indekslərə görə yalnız dəyişənləri göndəririk
      editedRows.forEach((rowIdx) => {
        const row = tableData[rowIdx];
        if (!row) return;
        const filled = row.filter((c) => c !== "" && c != null);
        if (filled.length < 5) return; // Boş və ya natamam sətirləri at

        allRows.push({
          id: row[0] || null,
          cari_kodu: row[1] || "",
          istifadeci_adi: row[2] || "",
          istifadeci_adi_2: row[3] || "",
          toplam_borc: row[4] || 0,
          odenen: row[5] || 0,
          qaliq: row[6] || 0,
          numayende: row[7] || "",
          telefon: row[8] || "",
          telefon_1: row[9] || "",
          telefon_2: row[10] || "",
          ev_telefonu: row[11] || "",
          anbar: row[12] || "",
          qebul_eden: row[13] || "",
          ozel_kodu_1: row[14] || "",
          ozel_kodu_2: row[15] || "",
          depozit: row[17] || 0,
          aktiv: row[18] || 0,
          yaranma_tarixi: parseDate(row[19]),
          son_islem_tarihi: parseDate(row[20]),
        });
      });

      if (allRows.length === 0) {
        showWarning("Heç bir dəyişiklik edilməyib!");
        return;
      }

      try {
        const res = await fetch("http://72.60.37.53:9110/update-customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customers: allRows }),
        });

        if (res.ok) {
          editedRows.clear(); // Dəyişiklikləri sıfırla!
          showSuccess("Müştəri məlumatları yadda saxlandı!");
          setTimeout(() => {
            location.reload();
          }, 1500);
        } else {
          const resData = await res.json();
          console.error("❌ Server Error:", resData.error || "Naməlum xəta");
          showError("Server xətası: " + (resData.error || "Naməlum xəta"));
        }
      } catch (err) {
        console.error("❌ Yadda saxlama xətası:", err);
        showError("Yadda saxlama xətası: " + err.message);
      }
    });
}

function destroyHotTable() {
  const container = document.querySelector(".joined_kassa_payments_table");

  if (!container) {
    console.warn("Cədvəl konteyneri tapılmadı!");
    return;
  }
  if (container.firstChild && container.firstChild.hot) {
    container.firstChild.hot.destroy();
    container.innerHTML = "";
  } else {
    container.innerHTML = "";
  }
}

// Müştəriyə aid məhsulları yüklə
function loadUserProducts(userCode) {
  fetch(
    `http://72.60.37.53:9110/user-products?userCode=${encodeURIComponent(
      userCode
    )}`
  )
    .then((response) => response.json())
    .then((data) => {
      const productsContainer = document.querySelector(".users_products");
      productsContainer.innerHTML = "";

      const tableWrapper = document.createElement("div");
      productsContainer.appendChild(tableWrapper);

      const productsData = data.map((product) => [
        product.id || "",
        product.fis || "",
        product.kod || "",
        product.gonderen || "",
        product.alici || "",
        product.elaqe || "",
        product.total_ctn || "",
        product.sayi || "",
        product.umumi_ceki || "",
        product.umumi_yuklenen || "",
        product.total_kub || "",
        product.qiymet || "",
        product.total_qiymet || "",
        product.extra_fee || 0,
        product.extra || "",
        product.yaradilma_tarixi ? new Date(product.yaradilma_tarixi).toLocaleDateString('az-AZ') : "",
      ]);

      const productsTable = new Handsontable(tableWrapper, {
        data: productsData,
        height: "auto",
        rowHeaders: true,
        colHeaders: [
          "ID",
          "FİŞ",
          "Kod",
          "Göndərən",
          "Alıcı",
          "Əlaqə",
          "Total CTN",
          "Say",
          "Ümumi Çəki",
          "Ümumi Yüklənən",
          "Total Kub",
          "Qiymət",
          "Total Qiymət",
          "Extra Fee",
          "Extra Açıqlama",
          "Tarix (Əlavə)",
        ],
        columns: [
          { data: 0, readOnly: true }, // id
          { data: 1 },
          { data: 2 },
          { data: 3 },
          { data: 4 },
          { data: 5 },
          { data: 6 },
          { data: 7 },
          { data: 8 },
          { data: 9 },
          { data: 10 },
          { data: 11 },
          { data: 12 },
          { data: 13 },
          { data: 14 },
          { data: 15 },
        ],
        minSpareRows: 1,
        contextMenu: true,
        filters: true,
        dropdownMenu: true,
        manualColumnResize: true,
        manualRowResize: true,
        autoColumnSize: true,
        licenseKey: "non-commercial-and-evaluation",
      });

      let saveProductsBtn = document.createElement("button");
      saveProductsBtn.id = "saveProductsBtn";
      saveProductsBtn.textContent = "Yadda saxla";
      saveProductsBtn.addEventListener("click", function () {
        const updatedRows = productsTable
          .getData()
          .filter((row) => row[0] !== "");
        const productsToSave = updatedRows.map((row) => ({
          id: row[0],
          fis: row[1],
          kod: row[2],
          gonderen: row[3],
          alici: row[4],
          elaqe: row[5],
          total_ctn: row[6],
          sayi: row[7],
          umumi_ceki: row[8],
          umumi_yuklenen: row[9],
          total_kub: row[10],
          qiymet: row[11],
          total_qiymet: row[12],
          extra_fee: row[13],
          extra: row[14],
          mehsul_aciqlamasi: row[15],
        }));

        fetch("http://72.60.37.53:9110/update-user-products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ products: productsToSave }),
        })
          .then((response) => response.json())
          .then((result) => {
            console.log(result.message || result.error);
            if (response.ok) {
              showSuccess("Məhsul məlumatları yadda saxlandı!");
              setTimeout(() => {
                location.reload();
              }, 1500);
            } else {
              showError("Server xətası: " + (result.error || "Naməlum xəta"));
            }
          })
          .catch((error) => {
            console.error("❌ Məhsullar yenilənərkən xəta:", error);
            showError("Məhsullar yenilənərkən xəta: " + error.message);
          });
      });

      productsContainer.appendChild(saveProductsBtn);
    })
    .catch((error) => {
      console.error("❌ İstifadəçi məhsulları yüklənərkən xəta:", error);
      showError("İstifadəçi məhsulları yüklənərkən xəta: " + error.message);
    });
  document.addEventListener("DOMContentLoaded", () => {
    const newRowButton = document.querySelector(".create_new_row");

    if (newRowButton) {
      newRowButton.addEventListener("click", () => {
        hot.alter("insert_row", 0);
      });
    } else {
      console.error("🚨 'create_new_row' tapılmadı!");
    }
  });
}

document.getElementById("customerSelect").addEventListener("change", () => {
  document.getElementById("exportBtn").style.display = "inline-block";
});

document.getElementById("closeModal").addEventListener("click", () => {
  document.getElementById("debtModal").style.display = "none";
});

function showSpinner() {
  document.getElementById("spinner").style.display = "block";
}

function hideSpinner() {
  document.getElementById("spinner").style.display = "none";
}

// kassa emeliyyat

// Tarixi formatlama funksiyası

// Oxunaqlı tarix (gün.ay.il saat:dəqiqə) üçün universal funksiya

// -------------------- Export Funksiyası --------------------

if (!localStorage.getItem("appPort")) {
  localStorage.setItem("appPort", "2540");
}

// 2️⃣ Butonları götür
const buttons = document.querySelectorAll(".port_button");
const savedPort = localStorage.getItem("appPort");

// 3️⃣ Aktiv buttonu işarələ
buttons.forEach((btn) => {
  if (btn.dataset.port === savedPort) {
    btn.classList.add("active");
  }
});

// 4️⃣ Button klik hadisəsi
buttons.forEach((button) => {
  button.addEventListener("click", () => {
    const port = button.dataset.port;
    localStorage.setItem("appPort", port);
    location.reload(); // 🔁 Səhifəni yenilə
  });
});

// 5️⃣ API adresini formalaşdır
const defaultPort = "2540";
const currentPort = localStorage.getItem("appPort") || defaultPort;
const API = `http://72.60.37.53:${currentPort}`;

function exportKassaPaymentsToExcel() {
  if (!hot) {
    showError("Cədvəl tapılmadı!");
    return;
  }
  console.log("ok2");

  const headers = hot.getColHeader();
  const data = hot.getData();
  const aoa = [headers, ...data];

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Kassa və Məhsullar");

  const now = new Date();
  const fileName = `kassa_payments_${now.getFullYear()}${(now.getMonth() + 1)
    .toString()
    .padStart(2, "0")}${now.getDate().toString().padStart(2, "0")}_${now
      .getHours()
      .toString()
      .padStart(2, "0")}${now.getMinutes().toString().padStart(2, "0")}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// -------------------- Tarix Format Funksiyaları --------------------
function formatDate2(dateStr) {
  if (!dateStr) return "";
  let match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!match) return dateStr;
  let [, year, month, day, hour, min] = match;
  return `${day}.${month}.${year} ${hour}:${min}`;
}

function formatDateForSave(str) {
  if (!str) return null;
  const parts = str.split(/[.\s:]+/);
  if (parts.length < 5) return null;
  const [day, month, year, hour, minute] = parts;
  return `${year}-${month}-${day} ${hour}:${minute}:00`;
}

function nowSQL() {
  const d = new Date();
  return `${d.getFullYear()}-${(d.getMonth() + 1)
    .toString()
    .padStart(2, "0")}-${d.getDate().toString().padStart(2, "0")} ${d
      .getHours()
      .toString()
      .padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}:00`;
}

// -------------------- Əsas Cədvəl Funksiyası --------------------
// -------------------- Filter Form & Table Logic --------------------
let isUpdatingInternally = false;

// document
//   .getElementById("applyFiltersBtn")
//   .addEventListener("click", fetchAndRenderJoinedKassaPayments);
document.getElementById("resetFiltersBtn").addEventListener("click", () => {
  [
    "filterEvrakNo",
    "filterCustomerCode",
    "filterOperator",
    "filterStartDate",
    "filterEndDate",
    "filterMinAmount",
    "filterMaxAmount",
    "filterKassaAdi",
    "filterQeyd",
    "filterGrup",
    "filterDovizNovu",
    "filterProductKod",
    "filterKonteyner",
  ].forEach((id) => (document.getElementById(id).value = ""));
  fetchAndRenderJoinedKassaPayments();
});

function renderStatisticsCards(data) {
  if (!Array.isArray(data)) return;

  const totalCount = data.length;
  const totalAmount = data.reduce(
    (sum, item) => sum + (parseFloat(item.mebleg) || 0),
    0
  );
  const customerSet = new Set(data.map((item) => item.musteri_kodu));
  const konteynerSet = new Set(
    data.map((item) => item.konteyner ?? item.konteyner_no)
  );

  const container = document.querySelector(".all_statistics");
  container.innerHTML = `
    <div class="stat-card">✅ Ümumi əməliyyat: <b>${totalCount}</b></div>
    <div class="stat-card">💰 Ümumi məbləğ: <b>${totalAmount.toFixed(
    2
  )}</b></div>
    <div class="stat-card">👥 Müştəri sayı: <b>${customerSet.size}</b></div>
    <div class="stat-card">📦 Konteyner sayı: <b>${konteynerSet.size}</b></div>
  `;
}

async function fetchAndRenderJoinedKassaPayments() {
  const spinner = document.getElementById("spinner");
  spinner.style.display = "block";

  const queryParams = new URLSearchParams();
  const inputMap = {
    evrak_no: "filterEvrakNo",
    musteri_kodu: "filterCustomerCode",
    emeliyyati_eden: "filterOperator",
    startDate: "filterStartDate",
    endDate: "filterEndDate",
    minAmount: "filterMinAmount",
    maxAmount: "filterMaxAmount",
    kassa_adi: "filterKassaAdi",
    qeyd: "filterQeyd",
    grup: "filterGrup",
    doviz_novu: "filterDovizNovu",
    product_kod: "filterProductKod",
    konteyner: "filterKonteyner",
  };

  for (const key in inputMap) {
    const val = document.getElementById(inputMap[key])?.value?.trim();
    if (val) queryParams.append(key, val);
  }

  const limit = parseInt(document.getElementById("limitKassa")?.value);
  queryParams.append("limit", isNaN(limit) || limit <= 0 ? 100 : limit);

  try {
    const url = `http://72.60.37.53:${currentPort}/get-joined-kassa-payments?${queryParams.toString()}`;
    const response = await fetch(url);
    const result = await response.json();
    const data = result.data || [];

    const tableData = data.map((row) => [
      row.id,
      row.evrak_no,
      row.musteri_kodu,
      row.musteri_adi,
      row.kassa_adi,
      row.emeliyyati_eden,
      formatDate2(row.emeliyyat_tarixi),
      row.mebleg,
      row.negd,
      row.kart,
      row.bank,
      row.depozit,
      row.kasaya_elave_mebleg,
      row.qeyd,
      row.doviz_novu,
      row.doviz_kursu,
      row.doviz_mebleg,
      row.azn_mebleg,
      row.grup,
      row.endirim,
      row.pp_id,
      row.product_kod,
      row.avans,
      row.say,
      formatDate2(row.pp_tarix),
      row.pp_endirim,
      row.konteyner,
      row.product_id,
    ]);

    const container = document.querySelector(".joined_kassa_payments_table");
    if (!container) return showError("Div tapılmadı!");
    if (container.firstChild?.hot) container.firstChild.hot.destroy();
    container.innerHTML = "";

    hot = new Handsontable(container, {
      data: tableData,
      colHeaders: [
        "ID",
        "Evrak №",
        "Müştəri Kodu",
        "Müştəri Adı",
        "Kassa Adı",
        "Əməliyyatı edən",
        "Əməliyyat Tarixi",
        "Məbləğ",
        "Nəğd",
        "Kart",
        "Bank",
        "Depozit",
        "Kasaya Əlavə Edilən Məbləğ",
        "Qeyd",
        "Döviz Növü",
        "Döviz Kursu",
        "Döviz Məbləği",
        "AZN Məbləği",
        "Qrup",
        "Endirim",
        "PP ID",
        "Product Kod",
        "Avans",
        "Say",
        "PP Tarix",
        "PP Endirim",
        "Konteyner",
        "Product ID",
      ],
      rowHeaders: true,
      height: 500,
      stretchH: "all",
      autoColumnSize: true,
      filters: true,
      dropdownMenu: true,
      contextMenu: true,
      manualRowResize: true,
      manualColumnResize: true,
      licenseKey: "non-commercial-and-evaluation",
      afterChange(changes, source) {
        if (!changes) return;
        // özümüz yazanda təkrar işləməsin
        if (source === "loadData" || source === "mirror" || source === "audit") return;

        const userTitle = localStorage.getItem("accessTitle") || "Unknown";
        const nowDateStr = nowSQL(); // "YYYY-MM-DD HH:mm:ss"

        const toNum = (v) => Number(String(v ?? 0).replace(",", ".")) || 0;
        const normGroup = (s) => String(s ?? "").toUpperCase().trim();

        changes.forEach(([rowIdx, colIdx, oldVal, newVal]) => {
          // hüceyrə dəyişibsə operator və tarixi yaz
          if (oldVal !== newVal) {
            hot.setDataAtCell(rowIdx, 5, userTitle, "audit");                 // Əməliyyatı edən
            hot.setDataAtCell(rowIdx, 6, formatDate2(nowDateStr), "audit");   // Əməliyyat Tarixi
            editedRows.add(rowIdx);
          }

          // yalnız "Məbləğ" kolonu (7) dəyişəndə və qrup ENDIRIM olduqda mirror et
          if (colIdx === 7) {
            const grup = normGroup(hot.getDataAtCell(rowIdx, 18)); // "Qrup"
            if (grup === "ENDIRIM") {
              const v = toNum(newVal);
              // 16: Döviz Məbləği, 17: AZN Məbləği, 25: PP Endirim
              hot.setDataAtCell(rowIdx, 16, v, "mirror");
              hot.setDataAtCell(rowIdx, 17, v, "mirror");
              hot.setDataAtCell(rowIdx, 25, v, "mirror");
            }
          }
        });
      },
    });

    return data; // ✅ ƏSAS ƏLAVƏ: statistik üçün lazım olacaq
  } catch (err) {
    console.error("Load error:", err);
    return []; // ⚠️ error olanda boş array qaytar
  } finally {
    spinner.style.display = "none";
  }
}

// Səhifə açılan zaman ən son 100 əməliyyatı yüklə
document.addEventListener("DOMContentLoaded", function () {
  fetchAndRenderJoinedKassaPayments("?limit=100");
  // Burada başqa event listener-lər əlavə edə bilərsən...
});

// Filter APPLY düyməsi
console.log("ok");

document.getElementById("applyFiltersBtn").onclick = async function () {
  const spinner = document.getElementById("spinner");
  spinner.style.display = "block";

  const params = {
    musteri_kodu: document.getElementById("filterCustomerCode").value.trim(),
    emeliyyati_eden: document.getElementById("filterOperator").value.trim(),
    startDate: document.getElementById("filterStartDate").value,
    endDate: document.getElementById("filterEndDate").value,
    minAmount: document.getElementById("filterMinAmount").value,
    maxAmount: document.getElementById("filterMaxAmount").value,
    kassa_adi: document.getElementById("filterKassaAdi").value.trim(),
    limit: 100,
  };

  Object.keys(params).forEach((k) => !params[k] && delete params[k]);
  let queryString = Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");

  try {
    const data = await fetchAndRenderJoinedKassaPayments(
      queryString ? `?${queryString}` : "?limit=100"
    );

    // ✅ Statistikaları render et
    renderStatisticsCards(data);
  } catch (err) {
    console.error("Filter load error:", err);
  } finally {
    spinner.style.display = "none";
  }
};

// Filter RESET düyməsi
document.getElementById("resetFiltersBtn").onclick = function () {
  document
    .querySelectorAll(".filter-form input")
    .forEach((i) => (i.value = ""));
  fetchAndRenderJoinedKassaPayments("?limit=100");
};

// -------------------- Yadda saxla funksiyası --------------------
async function saveEditedRows() {
  if (!hot) return;

  const allData = hot.getData();
  const kassaUpdates = [];
  const paymentUpdates = [];

  editedRows.forEach((idx) => {
    const row = allData[idx];
    if (!row || (!row[0] && !row[20])) return; // nə kassa id, nə də pp id varsa keç

    const pp_id = row[20];
    const product_kod = (row[21] ?? "").toString().trim(); // ✅ FİŞ (product_kod)

    // --- KASSA TRANSACTIONS ---
    if (row[0]) {
      kassaUpdates.push({
        id: row[0],                     // Kassa id
        evrak_no: row[1],
        musteri_kodu: row[2],
        musteri_adi: row[3],
        kassa_adi: row[4],
        emeliyyati_eden: row[5],
        emeliyyat_tarixi: formatDateForSave(row[6]),
        mebleg: row[7],
        negd: row[8],
        kart: row[9],
        bank: row[10],
        depozit: row[11],
        // row[12] = "Kasaya Əlavə Edilən Məbləğ" — kassanı artıq mebleg/negd/kart/bank-dan götürürük
        qeyd: row[13],
        doviz_novu: row[14],
        doviz_kursu: row[15],
        doviz_mebleg: row[16],
        azn_mebleg: row[17],
        grup: row[18],
        endirim: row[19],
        product_kod,                    // ✅ BURADA DA GÖNDƏR (ENDIRIM paylaması üçün lazımdır)
      });
    }

    // --- PRODUCT PAYMENTS ---
    if (pp_id && product_kod) {
      paymentUpdates.push({
        id: pp_id,                      // PP id
        product_kod,                    // ✅ FİŞ
        mebleg: row[7] ?? 0,
        doviz_mebleg: row[16],         // "Kasaya Əlavə Edilən Məbləğ"
        avans: row[22],
        say: row[23],
        tarix: formatDateForSave(row[24]),
        endirim: row[25],
        konteyner: row[26],
        product_id: row[27],
      });
    }
  });

  const spinnerEl = document.getElementById("spinner");
  if (spinnerEl) spinnerEl.style.display = "block";

  try {
    const body = JSON.stringify({ kassa: kassaUpdates, payments: paymentUpdates });
    console.log("SAVE PAYLOAD →", JSON.parse(body)); // debug üçün

    await fetch(`http://72.60.37.53:${currentPort}/update-joined-kassa-payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body
    });

    editedRows.clear();
    console.log("SAVE CLICKED!", { kassaUpdates, paymentUpdates });
    showSuccess("Kassa əməliyyatları yadda saxlandı!");
    
    setTimeout(() => {
      fetchAndRenderJoinedKassaPayments();
    }, 1500);
  } catch (err) {
    console.error("Save error:", err);
    showError("Yadda saxlanmadı: " + err.message);
  } finally {
    if (spinnerEl) spinnerEl.style.display = "none";
  }
}


// document
//   .getElementById("filterByDateBtn")
//   .addEventListener("click", async () => {
//     const limit = document.getElementById("customerLimitInput").value || 100;
//     const startDate = document.getElementById("startDate").value;
//     const endDate = document.getElementById("endDate").value;

//     await fetchAndRenderJoinedKassaPayments({ limit, startDate, endDate });
//   });

// -------------------- Səhifə yüklənəndə --------------------
document.addEventListener("DOMContentLoaded", function () {
  fetchAndRenderJoinedKassaPayments();
  // Export düyməsinin event listener-i burada olmalıdır!
  const exportBtn = document.getElementById("exportKassaPaymentsBtn");
  if (exportBtn) {
    exportBtn.addEventListener("click", exportKassaPaymentsToExcel);
  }
});

document.addEventListener("DOMContentLoaded", function () {
  const saveBtn = document.getElementById("saveKassaPaymentsBtn");
  if (saveBtn) {
    saveBtn.onclick = saveEditedRows;
  }
});
