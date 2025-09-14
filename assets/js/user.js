async function sendDataToServer(data, endpoint) {
  try {
    const response = await fetch(`http://72.60.37.53:${currentPort_user}/${endpoint}`, {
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
if (!localStorage.getItem("appPort")) {
  localStorage.setItem("appPort", "2541");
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
const defaultPort_user = "2541";
const currentPort_user = localStorage.getItem("appPort") || defaultPort_user;
const API = `http://72.60.37.53:${currentPort_user}`;

let allCustomers = [];
let editedRows = new Set();
let editedCells = new Map(); // Map<rowIndex, Set<columnIndex>>
let newRows = new Set(); // Новые добавленные строки
async function fetchAllCustomers() {
  const response = await fetch(`http://72.60.37.53:${currentPort_user}/get-customer`);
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
    const response = await fetch(`http://72.60.37.53:${currentPort_user}/get-customers`);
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

// Spinner functions
function showSpinner() {
  const spinner = document.getElementById('loadingSpinner');
  if (spinner) spinner.style.display = 'flex';
}

function hideSpinner() {
  const spinner = document.getElementById('loadingSpinner');
  if (spinner) spinner.style.display = 'none';
}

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
    `http://72.60.37.53:${currentPort_user}/get-customers?limit=${limit}`
  );
  const result = await response.json();
  allCustomers = result.customers || [];
  console.log(allCustomers);
  // Burada cədvəli yenidən qur (əgər lazımdırsa)
}

document.addEventListener("DOMContentLoaded", function () {
  const limit =
    parseInt(document.getElementById("customerLimitInput").value, 10) || 100;
  createUsersHandsontable(limit);

  // "Yenilə" düyməsinə klik edəndə:
  document
    .getElementById("refreshCustomersBtn")
    .addEventListener("click", function () {
      const limit =
        parseInt(document.getElementById("customerLimitInput").value, 10) ||
        100;
      createUsersHandsontable(limit);
    });
});

document
  .getElementById("filterByDateBtn")
  .addEventListener("click", function () {
    const limit =
      parseInt(document.getElementById("customerLimitInput").value, 10) || 100;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;

    createUsersHandsontable(limit, startDate, endDate);
  });

// Müştərilər üçün Handsontable yarat
async function createUsersHandsontable(
  limit = 100,
  startDate = "",
  endDate = ""
) {
  showSpinner(); // Показываем спиннер
  
  try {
    destroyHotTable();
    let url = `http://72.60.37.53:${currentPort_user}/get-customers?limit=${limit}`;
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
  // 💡 Qalıq avtomatik hesablanır
  hot.addHook("afterChange", function (changes, source) {
    if (!changes || source === "loadData") return;

    for (const [row, prop, oldValue, newValue] of changes) {
      if (prop === 4 || prop === 5) {
        const toplamBorc = parseFloat(hot.getDataAtCell(row, 4)) || 0;
        const odenen = parseFloat(hot.getDataAtCell(row, 5)) || 0;
        const qaliq = toplamBorc - odenen;
        hot.setDataAtCell(row, 6, qaliq);
      }
    }
  });

  // Улучшенное отслеживание изменений
  hot.addHook("afterChange", function (changes, source) {
    if (source === "loadData" || !changes) return;
    
    changes.forEach(([row, prop, oldValue, newValue]) => {
      if (oldValue !== newValue) {
        editedRows.add(row);
        
        // Отслеживаем конкретные измененные ячейки
        if (!editedCells.has(row)) {
          editedCells.set(row, new Set());
        }
        editedCells.get(row).add(prop);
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
      showSpinner();
      
      try {
        const tableData = hot.getData();
        const allRows = [];

        // Обрабатываем только измененные строки
        editedRows.forEach((rowIdx) => {
          const row = tableData[rowIdx];
          if (!row) return;
          
          const filled = row.filter((c) => c !== "" && c != null);
          if (filled.length < 1) return; // Boş və ya natamam sətirləri at

          const rowData = {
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
          };

          // Добавляем все данные строки
          allRows.push(rowData);
        });

        // Также обрабатываем новые строки отдельно
        newRows.forEach((rowIdx) => {
          // Проверяем, не обработали ли мы уже эту строку выше
          if (!editedRows.has(rowIdx)) {
            const row = tableData[rowIdx];
            if (!row) return;
            
            const filled = row.filter((c) => c !== "" && c != null);
            if (filled.length < 1) return;

            const rowData = {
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
            };

            allRows.push(rowData);
          }
        });

        // Отправляем данные
        if (allRows.length > 0) {
          // Отправляем только измененные строки
          const allCustomers = allRows;
          
          console.log("📤 Отправляем данные:", {
            editedRows: Array.from(editedRows),
            newRows: Array.from(newRows),
            totalRows: allCustomers.length,
            customers: allCustomers
          });

          const res = await fetch(`http://72.60.37.53:${currentPort_user}/update-customers`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ customers: allCustomers }),
          });

          if (res.ok) {
            editedRows.clear();
            editedCells.clear();
            newRows.clear();
            hideSpinner();
            location.reload();
          } else {
            const resData = await res.json();
            console.error("❌ Server Error:", resData.error || "Naməlum xəta");
            hideSpinner();
          }
        } else {
          hideSpinner();
        }
      } catch (err) {
        console.error("❌ Yadda saxlama xətası:", err);
        hideSpinner();
      }
    });

  // Yeni sətir
  document.querySelector(".create_new_row").addEventListener("click", () => {
    const newRow = new Array(hot.countCols()).fill("");
    const current = hot.getData();
    hot.loadData([newRow, ...current]);
    editedRows.add(0); // Əlavə etdiyimiz ən yuxarı sətirin indeksidir
    newRows.add(0); // Отмечаем как новую строку
    
    // Добавляем обработчик изменений для новой строки
    setTimeout(() => {
      hot.addHook("afterChange", function (changes, source) {
        if (source === "loadData" || !changes) return;
        
        changes.forEach(([row, prop, oldValue, newValue]) => {
          if (oldValue !== newValue && row === 0) {
            editedRows.add(row);
            newRows.add(row);
          }
        });
      });
    }, 100);
  });

  hideSpinner(); // Скрываем спиннер после загрузки
  } catch (error) {
    console.error("❌ Xəta createUsersHandsontable:", error);
    hideSpinner();
  }
}

function destroyHotTable() {
  const container = document.querySelector(".user_producs_table");
  if (container && container.firstChild && container.firstChild.hot) {
    container.firstChild.hot.destroy();
    container.innerHTML = "";
  } else {
    container.innerHTML = "";
  }
}

// Müştəriyə aid məhsulları yüklə
function loadUserProducts(userCode) {
  showSpinner(); // Показываем спиннер при загрузке продуктов
  
  fetch(
    `http://72.60.37.53:9110/user-products?userCode=${encodeURIComponent(
      userCode
    )}`
  )
    .then((response) => response.json())
    .then((data) => {
      hideSpinner(); // Скрываем спиннер после загрузки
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
        product.extra || "",
        product.mehsul_aciqlamasi || "",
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
          "Əlavə",
          "Məhsul Açıqlaması",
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
          extra: row[13],
          mehsul_aciqlamasi: row[14],
        }));

        fetch("http://72.60.37.53:9110/update-user-products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ products: productsToSave }),
        })
          .then((response) => response.json())
          .then((result) => {
          })
          .catch((error) => {
            console.error("❌ Məhsullar yenilənərkən xəta:", error);
          });
      });

      productsContainer.appendChild(saveProductsBtn);
    })
    .catch((error) => {
      console.error("❌ İstifadəçi məhsulları yüklənərkən xəta:", error);
      hideSpinner(); // Скрываем спиннер при ошибке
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

document.getElementById("openDebtModal").addEventListener("click", async () => {
  document.getElementById("debtModal").style.display = "block";
  const res = await fetch("http://72.60.37.53:9110/get-customer-debts");
  const { debts } = await res.json();

  const select = document.getElementById("customerSelect");
  select.innerHTML = "";

  debts.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.cari_kodu;
    opt.textContent = `${c.adi} ${c.soyadi} (${c.cari_kodu})`;
    select.appendChild(opt);
  });

  // BURDA SEHR GƏLİR! ✨
  new TomSelect("#customerSelect", {
    searchField: "text",
    maxOptions: 1000,
    placeholder: "Müştəri axtar...",
  });
});

document.getElementById("customerSelect").addEventListener("change", () => {
  document.getElementById("exportBtn").style.display = "inline-block";
});

document.getElementById("exportBtn").addEventListener("click", async () => {
  const userCode = document.getElementById("customerSelect").value;

  try {
    const res = await fetch(
      `http://72.60.37.53:${currentPort_user}/musteri-detalli?userCode=${userCode}`
    );
    const { customer, products } = await res.json();

    const workbook = XLSX.utils.book_new();

    // 1. Müştəri məlumatları (üst hissədə yan-yana)
    const customerHeaders = [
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
      "Depozit",
      "Aktiv",
      "Yaranma Tarixi",
      "Son İşləm Tarixi",
    ];

    const customerValues = [
      customer.id || "",
      customer.cari_kodu || "",
      customer.istifadeci_adi || "",
      customer.istifadeci_adi_2 || "",
      customer.toplam_borc || 0,
      customer.odenen || 0,
      customer.qaliq || 0,
      customer.numayende || "",
      customer.telefon || "",
      customer.telefon_1 || "",
      customer.telefon_2 || "",
      customer.ev_telefonu || "",
      customer.anbar || "",
      customer.qebul_eden || "",
      customer.ozel_kodu_1 || "",
      customer.ozel_kodu_2 || "",
      customer.depozit || 0,
      customer.aktiv || 0,
      customer.yaranma_tarixi || "",
      customer.son_islem_tarihi || "",
    ];

    const sheetData = [
      customerHeaders,
      customerValues,
      [], // boş sətir
    ];

    // 2. Məhsul məlumatlarını əlavə et (başlıqlar + data)
    if (products.length > 0) {
      const productHeaders = Object.keys(products[0]);
      const productData = products.map((product) =>
        productHeaders.map((key) => product[key])
      );
      sheetData.push(productHeaders, ...productData);
    }

    // 3. Sheet yaradıb kitaba əlavə et
    const sheet = XLSX.utils.aoa_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(workbook, sheet, "Müştəri və Məhsullar");

    // 4. Faylı yaz
    const fileName = `${customer.istifadeci_adi}_${userCode}_export.xlsx`;
    XLSX.writeFile(workbook, fileName);
  } catch (error) {
    console.error("❌ Excel export zamanı xəta:", error);
  }
});
document.getElementById("closeModal").addEventListener("click", () => {
  document.getElementById("debtModal").style.display = "none";
});

document.querySelector(".export-excel-btn").addEventListener("click", () => {
  if (!hot) {
    return;
  }

  const headers = hot.getColHeader(); // başlıqlar
  const data = hot.getData(); // data (iki ölçülü array)

  // Boş satırları atırıq
  const cleanedData = data.filter((row) =>
    row.some((cell) => cell !== "" && cell != null)
  );

  // Excel formatına salırıq
  const sheetData = [headers, ...cleanedData];

  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Müştəri Siyahısı");

  XLSX.writeFile(workbook, "musteri_siyahisi.xlsx");
});
