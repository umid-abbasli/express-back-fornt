let hot = null;
const fileInput = document.getElementById("excelFile");
const dropZone = document.getElementById("drop-zone");
const fileNameDisplay = document.getElementById("dropped-file-name");
const removeBtn = document.getElementById("remove-file");
const uploadDate = document.getElementById("uploadDate");
const API = "http://72.60.37.53:9110";

function showSpinner() {
  document.getElementById("global-spinner").style.display = "flex";
}
function hideSpinner() {
  document.getElementById("global-spinner").style.display = "none";
}

// Upload funksiyasına əlavə:
let modalHot = null;
function showExcelModalWithData(data, selectedDate) {
  document.getElementById("excel-upload-modal").style.display = "block";

  // Sıralar: [NO, KOD, B/L NO, TOURIST NAME, TOURIST PHONE, TOTAL LOADED, TOTAL WEIGHT, TOTAL CUB, RATE, OWER WEIGHT, OWER RATE, OW1 AMOUNT, TOTAL AMOUNT, DESCRIPTION, EX. EXPLANATION]
  const formattedData = data
    .filter((row) => {
      // başlıq, "N" sətiri və s. atılır
      return !(
        (row[0] && row[0].toString().trim().toUpperCase() === "N") ||
        (row[0] && row[0].toString().trim().toUpperCase() === "NO") ||
        (row[1] && row[1].toString().trim().toUpperCase() === "KOD")
      );
    })
    .map((row) => [
      "", // ID
      row[2] || "", // Fiş
      row[1] || "", // Kod
      row[3] || "", // Alıcı
      row[4] || "", // Əlaqə
      row[5] || 0, // Qutu sayı
      row[6] || 0, // Çəki
      parseFloat(row[7]) || 0, // Kub
      parseFloat(row[8]) || 0, // Qiymət
      parseFloat(row[9]) || 0, // Ower weight
      parseFloat(row[10]) || 0, // Ower rate
      parseFloat(row[11]) || 0, // Elave ceki qiymeti
      parseFloat(row[12]) || 0, // Yekun qiymet
      row[13] || "", // Açıqlama
      row[14] || "", // Extra
      parseFloat(row[15]) || 0, // *** Extra Fee (yeni əlavə)
      selectedDate, // Tarix
    ]);

  modalHot = new Handsontable(document.getElementById("modal-excel-table"), {
    data: formattedData,
    rowHeaders: true,
    colHeaders: [
      "ID",
      "Fiş",
      "Kod",
      "Alıcı",
      "Əlaqə",
      "Qutu sayı",
      "Çəki",
      "Kub",
      "Qiymət (Rate)",
      "Ower weight",
      "Ower rate",
      "Elave ceki qiyməti",
      "Yekun qiymət",
      "Açıqlama",
      "Extra",
      "Extra Fee", // yeni əlavə
      "Tarix",
    ],

    columns: [
      { data: 0, readOnly: true }, // ID
      { data: 1 }, // Fiş
      { data: 2 }, // Kod
      { data: 3 }, // Alıcı
      { data: 4 }, // Əlaqə
      { data: 5, type: "numeric" }, // Qutu sayı
      { data: 6, type: "numeric" }, // Çəki
      { data: 7, type: "numeric" }, // Kub
      { data: 8, type: "numeric" }, // Qiymət (Rate)
      { data: 9, type: "numeric" }, // Ower weight
      { data: 10, type: "numeric" }, // Ower rate
      { data: 11, type: "numeric" }, // Elave ceki qiyməti
      { data: 12, type: "numeric" }, // Yekun qiymət
      { data: 13 }, // Açıqlama
      { data: 14 }, // Extra
      { data: 15, type: "numeric" }, // Extra Fee (yeni əlavə)
      {
        data: 16,
        type: "date",
        dateFormat: "YYYY-MM-DD",
        correctFormat: true,
        defaultDate: selectedDate,
      }, // Tarix
    ],

    stretchH: "all",
    height: 400,
    licenseKey: "non-commercial-and-evaluation",
    afterChange: () => updateModalSums(),
    afterLoadData: () => updateModalSums(),
  });

  updateModalSums();
}

function updateModalSums() {
  if (!modalHot) return;

  const data = modalHot.getData();
  let totalCtn = 0,
    totalWeight = 0,
    totalKub = 0,
    totalAmount = 0;

  data.forEach((row) => {
    totalCtn += Math.round(parseFloat(row[5]) || 0); // Qutu sayı
    totalWeight += Math.round(parseFloat(row[6]) || 0); // Çəki
    totalKub += Math.round(parseFloat(row[7]) || 0); // Kub
    totalAmount += Math.round(parseFloat(row[12]) || 0); // Məbləğ (Yekun qiymət)
  });

  document.querySelector(".sum-ctn").textContent = totalCtn;
  document.querySelector(".sum-weight").textContent = totalWeight;
  document.querySelector(".sum-kub").textContent = totalKub;
  document.querySelector(".sum-amount").textContent = totalAmount;
}

document.getElementById("save-uploaded-excel-btn").onclick = async () => {
  const allRows = modalHot.getData();

  // "N", "Fiş№" və sətiri atırıq
  const filtered = allRows.filter((row) => {
    const isHeaderRow =
      row[0]?.toString().trim().toUpperCase() === "N" ||
      row[1]?.toString().trim().toUpperCase() === "FİŞ№";
    // Fiş və Kod boş olmasın, əks halda ignore
    return !isHeaderRow && row[1] && row[2];
  });

  if (filtered.length === 0) {
    toastr.warning(
      "⚠️ Keçərli məlumat tapılmadı. Başlıq sətiri yəqin hələ də içindədir!"
    );
    return;
  }

  const cleaned = filtered.map((row) => ({
    id: row[0], // boş olmalı (autoinc)
    fis: row[1] || "",
    kod: row[2] || "",
    alici: row[3] || "",
    elaqe: row[4] || "",
    total_ctn: row[5] || 0,
    umumi_ceki: row[6] || 0,
    total_kub: row[7] || 0,
    qiymet: row[8] || 0,
    elave_ceki: row[9] || 0,
    elave_ceki_tarifi: row[10] || 0,
    elave_ceki_total_qiymet: row[11] || 0,
    total_qiymet: row[12] || 0,
    mehsul_aciqlamasi: row[13] || "",
    extra: row[14] || "",
    extra_fee: row[15] || 0, // yeni əlavə
    yaradilma_tarixi: row[16] || "",
  }));

  try {
    const response = await fetch(`${API}/save-products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ products: cleaned }),
    });

    const result = await response.json();

    if (!response.ok) {
      toastr.error(`🚫 Xəta: ${result.error || "Məlumat saxlanmadı!"}`);
      return;
    }

    const inserted = result.inserted ?? 0;
    const updated = result.updated ?? 0;
    const skipped = result.skipped ?? 0;

    const parts = [];
    if (inserted > 0) parts.push(`✅ Əlavə: ${inserted}`);
    if (updated > 0) parts.push(`🛠️ Yenilənmiş: ${updated}`);
    if (skipped > 0) parts.push(`⏭️ Keçildi: ${skipped}`);

    toastr.success(parts.join(" | "));
    document.getElementById("excel-upload-modal").style.display = "none";
  } catch (error) {
    console.error("❌ Serverlə əlaqə zamanı xəta:", error);
    toastr.error("🧨 Serverlə əlaqə zamanı xəta baş verdi!");
  }
};

document.querySelector(".upload-button").addEventListener("click", async () => {
  const file = fileInput.files[0];
  const selectedDate = uploadDate.value;

  if (!file || !selectedDate) {
    alert("Fayl və tarix mütləqdir!");
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const data = new Uint8Array(e.target.result);
    const workbook = XLSX.read(data, { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const raw = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

    const tableData = raw.slice(4).filter((row) => {
      // 3 əsas sahə: Fiş, Kod, Alıcı (TOURIST NAME)
      const emptyCount = [row[0], row[1], row[4]].filter(
        (cell) => !cell || cell.toString().trim() === ""
      ).length;
      return emptyCount < 2 && row.some((cell) => cell !== "");
    });

    // 🔥 Modalı göstər!
    showExcelModalWithData(tableData, selectedDate);
  };
  reader.readAsArrayBuffer(file);
});

// Dragover class
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

// Fayl atılanda
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");

  const file = e.dataTransfer.files[0];
  if (file) {
    fileInput.files = e.dataTransfer.files;
    fileNameDisplay.textContent = file.name;
    removeBtn.style.display = "inline";
  }
});

// Fayl silmə
removeBtn.addEventListener("click", () => {
  fileInput.value = "";
  fileNameDisplay.textContent = "";
  removeBtn.style.display = "none";
});

document
  .getElementById("product_owner_code")
  .addEventListener("click", async (event) => {
    const selectedUserCode = event.target.value;

    if (!selectedUserCode) {
      // If no user code is selected, do nothing
      return;
    }

    try {
      // Fetch the user details based on the selected user code
      const response = await fetch(
        `${API}/get-user-details?userCode=${encodeURIComponent(
          selectedUserCode
        )}`
      );

      // Check if the response is okay
      const result = await response.json();

      if (response.ok && result.user) {
        // Populate the inputs with the user details
        document.getElementById("product_owner_name").value =
          result.user.customer_name;
        document.getElementById("product_owner_phone").value =
          result.user.customer_number;
      } else {
        alert("User details not found");
      }
    } catch (error) {
      console.error("Error fetching user details:", error);
      alert("An error occurred while fetching user details.");
    }
  });

document.addEventListener("DOMContentLoaded", function () {
  let productOwnerPhone = document.querySelector("#product_owner_phone");
  let productOwnerPhone_select = document.querySelector(".absolute_select");
  let productOwnerName = document.querySelector("#product_owner_name");
  let productOwnerCode = document.querySelector("#product_owner_code");

  // Function to fetch user phone numbers and names from the server
  // async function fetchUserPhones() {
  //   try {
  //     const response = await fetch("${API}/get-user-phones");
  //     const result = await response.json();

  //     if (response.ok) {
  //       return result.users; // Return the list of users
  //     } else {
  //       alert("Failed to load users");
  //       return [];
  //     }
  //   } catch (error) {
  //     console.error("Error fetching user phone numbers:", error);
  //     alert("An error occurred while fetching user data.");
  //     return [];
  //   }
  // }

  // Function to filter and display users based on phone number input
  productOwnerPhone.addEventListener("input", async function () {
    const searchTerm = productOwnerPhone.value.trim();

    // If the input is empty, hide the dropdown
    if (searchTerm === "") {
      productOwnerPhone_select.classList.remove("active");
      return;
    }

    const users = await fetchUserPhones(); // Fetch the users from the server
    const filteredUsers = users.filter(
      (user) => user.customer_number.includes(searchTerm) // Match phone number
    );

    // Clear any previous search results
    productOwnerPhone_select.innerHTML = "";

    // If there are matching users, show them in the dropdown
    if (filteredUsers.length > 0) {
      filteredUsers.forEach((user) => {
        const li = document.createElement("li");
        li.textContent = `${user.customer_name} - ${user.customer_number}`;

        // When a list item is clicked, populate the input field with the phone number
        li.addEventListener("click", function () {
          // Populate the inputs with user information
          productOwnerPhone.value = user.customer_number; // Fill the phone input
          productOwnerName.value = user.customer_name; // Fill the name input
          productOwnerCode.value = user.customer_code; // Set the customer code in the select dropdown

          // Hide the dropdown after selection
          productOwnerPhone_select.classList.remove("active");
        });

        productOwnerPhone_select.appendChild(li);
      });

      productOwnerPhone_select.classList.add("active"); // Show the dropdown
    } else {
      productOwnerPhone_select.classList.remove("active"); // Hide dropdown if no matches
    }
  });

  // Close the dropdown if clicking outside the input or dropdown
  document.addEventListener("click", function (event) {
    // Check if the click was outside of the input field or dropdown
    if (
      !productOwnerPhone.contains(event.target) &&
      !productOwnerPhone_select.contains(event.target)
    ) {
      productOwnerPhone_select.classList.remove("active");
    }
  });
});

// Call the function to load products when the page loads

document.addEventListener("DOMContentLoaded", function () {
  const switchButton = document.querySelector(".switch_tables");
  const mainTable = document.querySelector(".main_table");
  const excelTable = document.querySelector("#excel_table");

  // İlk olaraq Excel cədvəlini gizlədək
  // excelTable.style.display = "none";

  switchButton.addEventListener("click", function () {
    if (mainTable.style.display === "none") {
      mainTable.style.display = "block";
      excelTable.style.display = "none";
    } else {
      mainTable.style.display = "none";
      excelTable.style.display = "block";
    }
  });
});

document.addEventListener("DOMContentLoaded", async function () {
  const container = document.getElementById("excel-like-table");

  async function fetchProducts() {
    showSpinner(); // 💥 Spinneri göstər

    try {
      const response = await fetch(`${API}/get-products`);
      if (!response.ok) throw new Error("Məhsullar yüklənə bilmir!");
      return await response.json();
    } catch (error) {
      console.error("❌ Xəta fetchProducts:", error);
      return { products: [], total: 0 };
    } finally {
      hideSpinner(); // 💥 Spinneri gizlət
    }
  }

  // Konteyner nömrələrini yükləyən funksiya
  async function fetchContainers() {
    try {
      const response = await fetch(`${API}/get-containers`);
      if (!response.ok) throw new Error("Konteynerlər yüklənə bilmir!");
      const containers = await response.json();
      return containers.map((c) => c.container_number);
    } catch (error) {
      console.error("❌ Xəta fetchContainers:", error);
      return [];
    }
  }

  // Məhsul sahibinin kodlarını yükləyən funksiya (serverdə /get-user-phones endpoint-i mövcuddur)
  async function fetchOwnerCodes() {
    try {
      const response = await fetch(`${API}/get-user-phones`);
      const result = await response.json();
      if (response.ok && result.customers) {
        return result.customers.map((user) => ({
          label: `${user.customer_code} - ${user.customer_name}`,
          value: user.customer_code,
          phone: user.customer_number,
          name: user.customer_name, // ✅ ADI ayrıca saxla
        }));
      } else {
        return [];
      }
    } catch (error) {
      console.error("Error fetching owner codes:", error);
      return [];
    }
  }

  // Yenilənmiş məlumatları serverə göndərən funksiya
  async function sendDataToServer(data, endpoint) {
    console.log(
      `📩 ${endpoint} üçün göndərilən məlumat:`,
      JSON.stringify(data, null, 2)
    );
    try {
      const response = await fetch(`${API}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: data }),
      });
      const result = await response.json();
      console.log("✅ Serverdən cavab:", result);

      // 💥 Səhifəni yenilə
      window.location.reload();
      if (response.ok) {
        showModalMessage("✅ Dəyişikliklər uğurla yadda saxlandı!");
      } else {
        showModalMessage(`❌ Xəta: ${result.error}`);
      }
    } catch (error) {
      showModalMessage("❌ Yadda saxlanma zamanı xəta baş verdi.");
    }
  }

  // Modal mesaj göstərən funksiya
  function showModalMessage(message) {
    const modal = document.getElementById("errorModal");
    const messageBox = document.getElementById("modal-message");
    const closeButton = document.querySelector(".close-modal");

    messageBox.innerText = message;
    modal.style.display = "block";

    closeButton.onclick = function () {
      modal.style.display = "none";
    };

    window.onclick = function (event) {
      if (event.target === modal) {
        modal.style.display = "none";
      }
    };
  }

  function roundIfNumber(value) {
    const num = parseFloat(value);
    return isNaN(num) ? value : parseFloat(num.toFixed(2));
  }

  async function fetchContainers() {
    try {
      const response = await fetch(`${API}/get-containers`);
      const result = await response.json();
      return result.map((c) => ({
        number: c.container_number,
        name: c.container_name,
      }));
    } catch (err) {
      console.error("❌ Konteynerləri yükləmək olmadı:", err);
      return [];
    }
  }

  async function createHandsontable() {
    const { products = [] } = await fetchProducts();
    const containerList = await fetchContainers();
    const ownerCodes = await fetchOwnerCodes();

    const emptyRow = new Array(26).fill("");

    let data = products.map((product) => [
      product.id || "", // 0 - ID
      product.konteyner_nomresi || "", // 1 - Konteyner Nömrəsi
      product.container_name  || "", // 2 - Konteyner Adı
      product.fis || "", // 3
      product.kod || "", // 4
      product.gonderen || "", // 5
      product.alici || "", // 6
      product.elaqe || "", // 7
      product.total_ctn || "", // 8
      product.sayi || "", // 9
      roundIfNumber(product.umumi_ceki) || "", // 10
      roundIfNumber(product.umumi_yuklenen) || "", // 11
      roundIfNumber(product.total_kub) || "", // 12
      roundIfNumber(product.qiymet) || "", // 13
      product.hesablanma_usulu || "", // 14
      Number(product.total_qiymet)?.toFixed(2) || "", // 15
      Number(product.odenen)?.toFixed(2) || "", // 16
      (Number(product.total_qiymet) - Number(product.odenen))?.toFixed(2) || "", // 17
      product.elave_ceki || "", // 18
      product.elave_ceki_tarifi || "", // 19
      product.elave_ceki_total_qiymet || "", // 20
      product.extra || "", // 21
      roundIfNumber(product.avans) || "", // 22
      product.extra_fee || "", // 23
      product.mehsul_aciqlamasi || "", // 24
      product.yaradilma_tarixi || new Date().toISOString().split("T")[0], // 25
    ]);

    data.unshift(emptyRow);

    const container = document.getElementById("excel-like-table");
    hot = new Handsontable(container, {
      data: data,
      rowHeaders: true,
      colHeaders: [
        "ID",
        "Konteyner Nömrəsi",
        "Konteyner Adı",
        "Fiş",
        "Kod",
        "Göndərən",
        "Alıcı",
        "Əlaqə",
        "Qutu Sayı",
        "Say",
        "Ümumi Çəki",
        "Ümumi Yüklənən",
        "Həcm (kub)",
        "Qiymət",
        "Hesablanma üsulu",
        "Ümumi Qiymət",
        "Ödənən",
        "Qalıq",
        "Əlavə Çəki",
        "Əlavə Çəki Tarifi",
        "Əlavə Çəki Qiyməti",
        "Əlavə",
        "Avans",
        "Əlavə Xərc",
        "Məhsul Açıqlaması",
        "Yaradılma Tarixi",
      ],
      columns: [
        { data: 0, readOnly: true },
        {
          data: 1,
          type: "dropdown",
          source: containerList.map((c) => c.number),
          strict: true,
          allowInvalid: false,
        },
        { data: 2 },
        { data: 3 },
        { data: 4 },
        {
          data: 5,
          type: "dropdown",
          source: ownerCodes.map((o) => o.label),
          strict: true,
          allowInvalid: false,
        },
        { data: 6 },
        { data: 7 },
        { data: 8 },
        { data: 9 },
        { data: 10 },
        { data: 11 },
        { data: 12 },
        { data: 13 },
        {
          data: 14,
          type: "dropdown",
          source: ["ceki", "kub", "xususi"],
        },
        { data: 15 },
        { data: 16 },
        { data: 17 },
        { data: 18 },
        { data: 19 },
        { data: 20 },
        { data: 21 },
        { data: 22 },
        { data: 23 },
        {
          data: 24,
          width: 450,
          renderer: descriptionCellRenderer,
        },
        {
          data: 25,
          type: "date",
          dateFormat: "YYYY-MM-DD",
          correctFormat: true,
          defaultDate: new Date().toISOString().substring(0, 10),
          allowInvalid: false,
          renderer: function (
            instance,
            td,
            row,
            col,
            prop,
            value,
            cellProperties
          ) {
            const displayValue = value ? value.toString().substring(0, 10) : "";
            Handsontable.renderers.TextRenderer.apply(this, [
              instance,
              td,
              row,
              col,
              prop,
              displayValue,
              cellProperties,
            ]);
          },
        },
      ],
      minSpareRows: 0,
      height: "auto",
      stretchH: "all",
      contextMenu: true,
      manualColumnResize: true,
      manualRowResize: true,
      filters: true,
      dropdownMenu: true,
      columnSorting: true,
      autoColumnSize: true,
      licenseKey: "non-commercial-and-evaluation",
      afterChange: async function (changes, source) {
        if (source === "edit") {
          const owners = await fetchOwnerCodes();

          for (let [row, col, oldValue, newValue] of changes) {
            if ([10, 12, 13, 14].includes(col)) {
              const umumi_ceki = parseFloat(hot.getDataAtCell(row, 10)) || 0;
              const total_kub = parseFloat(hot.getDataAtCell(row, 12)) || 0;
              const qiymet = parseFloat(hot.getDataAtCell(row, 13)) || 0;
              const hesablanma_usulu = hot.getDataAtCell(row, 14);
              let total_qiymet = "";

              if (hesablanma_usulu === "ceki") {
                total_qiymet = (umumi_ceki * qiymet).toFixed(2);
              } else if (hesablanma_usulu === "kub") {
                total_qiymet = (total_kub * qiymet).toFixed(2);
              } else if (hesablanma_usulu === "xususi") {
                total_qiymet = hot.getDataAtCell(row, 15);
              }

              if (hesablanma_usulu !== "xususi") {
                hot.setDataAtCell(row, 15, total_qiymet);
              }
            }

            if (col === 5) {
              const matchedOwner = owners.find(
                (owner) => owner.label === newValue
              );
              if (matchedOwner) {
                const [, name] = matchedOwner.label.split(" - ");
                hot.setDataAtCell(row, 6, name);
                hot.setDataAtCell(row, 7, matchedOwner.phone);
                hot.setDataAtCell(row, 4, matchedOwner.value);
              }
            }

            if (col === 3) {
              const matchedOwner = owners.find(
                (owner) => owner.label === newValue
              );
              if (matchedOwner) {
                const [, name] = matchedOwner.label.split(" - ");
                hot.setDataAtCell(row, 5, name);
                hot.setDataAtCell(row, 7, matchedOwner.phone);
                hot.setDataAtCell(row, 4, matchedOwner.value);
              }
            }

            if (col === 1) {
              const matchedContainer = containerList.find(
                (c) => c.number === newValue
              );
              if (matchedContainer) {
                hot.setDataAtCell(row, 2, matchedContainer.name);
              }
            }
          }
        }
      },
    });
  }

  function descriptionCellRenderer(
    instance,
    td,
    row,
    col,
    prop,
    value,
    cellProperties
  ) {
    // Maksimum görünən simvol sayı (istəyə görə dəyiş)
    const maxLength = 40;
    let displayValue = value;
    if (value && value.length > maxLength) {
      displayValue = value.substring(0, maxLength) + "...";
      td.title = value; // Tooltip kimi tam mətni göstər
      td.style.cursor = "pointer";
      td.classList.add("show-full-desc");
    }
    Handsontable.renderers.TextRenderer.apply(this, [
      instance,
      td,
      row,
      col,
      prop,
      displayValue,
      cellProperties,
    ]);
  }

  // Ən üstdə boş sətr yaratmaq funksiyası
  function addEmptyRowAtTop(hotInstance) {
    const colCount = hotInstance.countCols();
    const newEmptyRow = new Array(colCount).fill("");
    const currentData = hotInstance.getData();
    const newData = [newEmptyRow, ...currentData];
    hotInstance.loadData(newData);
  }

  // Dəyişmiş sətrləri "changed-row" sinfi ilə işarələyir
  function markRowAsChanged(hotInstance, changes) {
    changes.forEach((change) => {
      const row = change[0];
      hotInstance.setCellMeta(row, 0, "className", "changed-row");
    });
    hotInstance.render();
  }

  // "Yeni sətr yarat" düyməsi
  document.querySelector(".create_new_row").addEventListener("click", () => {
    addEmptyRowAtTop(hot);
  });

document.getElementById("save_btn").addEventListener("click", async () => {
  const allRows = [];

  hot.getData().forEach((row) => {
    const isExistingRow = !!row[0];

    // container_name  (index 2) və id (index 0) nəzərə alınmadan boşluq yoxlanışı
    const isAllEmpty = row
      .filter((_, i) => i !== 0 && i !== 2) 
      .every((cell) => cell === "" || cell === null || cell === 0);

    // Tamamilə boş və yeni sətirdirsə → keç
    if (!isExistingRow && isAllEmpty) return;

    // Tamamilə boş və mövcud sətirdirsə → silinməyə namizəd
    if (isExistingRow && isAllEmpty) {
      allRows.push({
        id: row[0],
        konteyner_nomresi: "",
        container_name : "",
        fis: "",
        kod: "",
        gonderen: "",
        alici: "",
        elaqe: "",
        total_ctn: 0,
        sayi: 0,
        umumi_ceki: 0,
        umumi_yuklenen: 0,
        total_kub: 0,
        qiymet: 0,
        hesablanma_usulu: "",
        total_qiymet: 0,
        odenen: 0,
        qaliq: 0,
        elave_ceki: 0,
        elave_ceki_tarifi: 0,
        elave_ceki_total_qiymet: 0,
        extra: "",
        avans: 0,
        extra_fee: 0,
        mehsul_aciqlamasi: "",
        yaradilma_tarixi: "",
        user_id: localStorage.getItem("user_id") || null,
        deleted: true, // istəyə görə backend-də fərqləndirmək üçün
      });
      return;
    }

    // Yığılacaq məlumat
    const productData = {
      id: row[0],
      konteyner_nomresi: row[1],
      container_name : row[2],
      fis: row[3],
      kod: row[4],
      gonderen: row[5],
      alici: row[6],
      elaqe: row[7],
      total_ctn: parseInt(row[8]) || 0,
      sayi: parseInt(row[9]) || 0,
      umumi_ceki: parseFloat(row[10]) || 0,
      umumi_yuklenen: parseFloat(row[11]) || 0,
      total_kub: parseFloat(row[12]) || 0,
      qiymet: parseFloat(row[13]) || 0,
      hesablanma_usulu: row[14],
      total_qiymet: parseFloat(row[15]) || 0,
      odenen: parseFloat(row[16]) || 0,
      qaliq: parseFloat(row[17]) || 0,
      elave_ceki: parseFloat(row[18]) || 0,
      elave_ceki_tarifi: parseFloat(row[19]) || 0,
      elave_ceki_total_qiymet: parseFloat(row[20]) || 0,
      extra: row[21],
      avans: parseFloat(row[22]) || 0,
      extra_fee: parseFloat(row[23]) || 0,
      mehsul_aciqlamasi: row[24],
      yaradilma_tarixi: row[25]
        ? row[25].toString().substring(0, 10)
        : new Date().toISOString().substring(0, 10),
      user_id: localStorage.getItem("user_id") || null,
    };

    allRows.push(productData);
  });

  await sendDataToServer(allRows, "save-products");
});


  async function createHandsontable() {
    const { products = [] } = await fetchProducts();
    const containers = await fetchContainers(); // genişləndirilmiş obyekt
    const ownerCodes = await fetchOwnerCodes();

    const emptyRow = new Array(23).fill("");

    const data = products.map((product) => [
      product.id || "", // 0 - ID
      product.konteyner_nomresi || "", // 1 - Konteyner nömrəsi
      product.container_name  || "",
      product.fis || "", // 3
      product.kod || "", // 4
      product.gonderen || "", // 5
      product.alici || "", // 6
      product.elaqe || "", // 7
      product.total_ctn || "", // 8
      roundIfNumber(product.umumi_ceki) || "", // 9
      roundIfNumber(product.total_kub) || "", // 10
      roundIfNumber(product.qiymet) || "", // 11
      product.hesablanma_usulu || "", // 12
      Number(product.total_qiymet)?.toFixed(2) || "", // 13
      Number(product.odenen)?.toFixed(2) || "", // 14
      (Number(product.total_qiymet) - Number(product.odenen))?.toFixed(2) || "", // 15
      product.elave_ceki || "", // 16
      product.elave_ceki_tarifi || "", // 17
      product.elave_ceki_total_qiymet || "", // 18
      product.extra || "", // 19
      roundIfNumber(product.avans) || "", // 20
      product.extra_fee || 0, // 21
      product.mehsul_aciqlamasi || "", // 22
      product.yaradilma_tarixi || new Date().toISOString().split("T")[0], // 23
    ]);

    data.unshift(emptyRow);

    const container = document.getElementById("excel-like-table");
    hot = new Handsontable(container, {
      data,
      rowHeaders: true,
      colHeaders: [
        "ID",
        "Konteyner Nömrəsi",
        "Konteyner Adı",
        "Fiş",
        "Müştəri kodu",
        "Göndərən",
        "Alıcı",
        "Əlaqə",
        "Ümumi Qutu Sayı",
        "Ümumi Çəki",
        "Ümumi Həcmi (kub)",
        "Qiymət",
        "Hesablanma üsulu",
        "Ümumi Qiymət",
        "Ödənən",
        "Qalıq",
        "Əlavə Çəki",
        "Əlavə Çəki Tarifi",
        "Əlavə Çəki Qiyməti",
        "Əlavə",
        "Avans",
        "Extra Fee",
        "Məhsul Açıqlaması",
        "Yaradılma Tarixi",
      ],

      columns: [
        { data: 0, readOnly: true }, // ID
        {
          data: 1,
          type: "dropdown",
          source: containers.map((c) => c.number),
          strict: true,
          allowInvalid: false,
        }, // konteyner_nomresi
        { data: 2 }, // container_name 
        { data: 3 }, // fis
        { data: 4 }, // kod
        { data: 5 }, // gonderen
        {
          data: 6,
          type: "dropdown",
          source: ownerCodes.map((o) => o.label),
          strict: true,
          allowInvalid: false,
        }, // alici
        { data: 7 }, // elaqe
        { data: 8 }, // total_ctn
        { data: 9 }, // umumi_ceki
        { data: 10 }, // total_kub
        { data: 11 }, // qiymet
        {
          data: 12,
          type: "dropdown",
          source: ["ceki", "kub", "xususi"],
        },
        { data: 13 }, // total_qiymet
        { data: 14 }, // odenen
        { data: 15 }, // qaliq
        { data: 16 }, // elave_ceki
        { data: 17 }, // elave_ceki_tarifi
        { data: 18 }, // elave_ceki_total_qiymet
        { data: 19 }, // extra
        { data: 20 }, // avans
        { data: 21, type: "numeric" }, // extra_fee
        { data: 22, width: 450, renderer: descriptionCellRenderer },
        {
          data: 23,
          type: "date",
          dateFormat: "YYYY-MM-DD",
          correctFormat: true,
          allowInvalid: false,
          defaultDate: new Date().toISOString().split("T")[0],
          renderer(instance, td, row, col, prop, value, cellProperties) {
            const displayValue = value ? value.toString().substring(0, 10) : "";
            Handsontable.renderers.TextRenderer.apply(this, [
              instance,
              td,
              row,
              col,
              prop,
              displayValue,
              cellProperties,
            ]);
          },
        },
      ],
      minSpareRows: 0,
      height: "auto",
      stretchH: "all",
      contextMenu: true,
      manualColumnResize: true,
      manualRowResize: true,
      filters: true,
      dropdownMenu: true,
      columnSorting: true,
      autoColumnSize: true,
      licenseKey: "non-commercial-and-evaluation",

      afterChange: async function (changes, source) {
        if (source === "edit") {
          const owners = await fetchOwnerCodes();

          for (let [row, col, oldValue, newValue] of changes) {
            // Qiymət dəyişəndə total qiymət yenilə
            if ([7, 8, 9, 10].includes(col)) {
              const umumi_ceki = parseFloat(hot.getDataAtCell(row, 7)) || 0;
              const total_kub = parseFloat(hot.getDataAtCell(row, 8)) || 0;
              const qiymet = parseFloat(hot.getDataAtCell(row, 9)) || 0;
              const hesablanma_usulu = hot.getDataAtCell(row, 10);
              let total_qiymet = "";

              if (hesablanma_usulu === "ceki") {
                total_qiymet = (umumi_ceki * qiymet).toFixed(2);
              } else if (hesablanma_usulu === "kub") {
                total_qiymet = (total_kub * qiymet).toFixed(2);
              } else if (hesablanma_usulu === "xususi") {
                total_qiymet = hot.getDataAtCell(row, 11);
              }

              if (hesablanma_usulu !== "xususi") {
                hot.setDataAtCell(row, 11, total_qiymet);
              }
            }

            // Alıcı dəyişibsə
            if (col === 4) {
              const matchedOwner = owners.find(
                (owner) => owner.label === newValue
              );
              if (matchedOwner) {
                const [, name] = matchedOwner.label.split(" - ");
                hot.setDataAtCell(row, 4, name);
                hot.setDataAtCell(row, 5, matchedOwner.phone);
                hot.setDataAtCell(row, 2, matchedOwner.value);
              }
            }

            // Göndərən dəyişibsə
            if (col === 3) {
              const matchedOwner = owners.find(
                (owner) => owner.label === newValue
              );
              if (matchedOwner) {
                const [, name] = matchedOwner.label.split(" - ");
                hot.setDataAtCell(row, 3, name);
                hot.setDataAtCell(row, 5, matchedOwner.phone);
                hot.setDataAtCell(row, 2, matchedOwner.value);
              }
            }

            // Konteyner nömrəsi dəyişibsə, konteyner adını yaz
            if (col === 1) {
              const matched = containers.find((c) => c.number === newValue);
              if (matched) {
                hot.setDataAtCell(row, 2, matched.name);
              }
            }
          }
        }
      },
    });
  }

  function descriptionCellRenderer(
    instance,
    td,
    row,
    col,
    prop,
    value,
    cellProperties
  ) {
    const maxLength = 40;
    let displayValue = value;
    if (value && value.length > maxLength) {
      displayValue = value.substring(0, maxLength) + "...";
      td.title = value;
      td.style.cursor = "pointer";
      td.classList.add("show-full-desc");
    }
    Handsontable.renderers.TextRenderer.apply(this, [
      instance,
      td,
      row,
      col,
      prop,
      displayValue,
      cellProperties,
    ]);
  }

  // Ən üstdə boş sətr yaratmaq funksiyası
  function addEmptyRowAtTop(hotInstance) {
    const colCount = hotInstance.countCols();
    const newEmptyRow = new Array(colCount).fill("");
    const currentData = hotInstance.getData();
    const newData = [newEmptyRow, ...currentData];
    hotInstance.loadData(newData);
  }

  document.querySelector(".create_new_row").addEventListener("click", () => {
    addEmptyRowAtTop(hot);
  });

document.getElementById("save_btn").addEventListener("click", async () => {
  const allRows = [];
  hot.getData().forEach((row) => {
    const isExistingRow = !!row[0];

    // ID və container_name  (2) atlanır
    const isAllEmpty = row
      .filter((_, i) => i !== 0 && i !== 2)
      .every((cell) => cell === "" || cell === null || cell === 0);

    // SİLİNƏCƏK sətir
    if (isExistingRow && isAllEmpty) {
      allRows.push({
        id: row[0],
        fis: "",
        kod: "",
        gonderen: "",
        alici: "",
        elaqe: "",
        total_ctn: 0,
        sayi: 0,
        umumi_ceki: 0,
        umumi_yuklenen: 0,
        total_kub: 0,
        qiymet: 0,
        hesablanma_usulu: "",
        total_qiymet: 0,
        odenen: 0,
        qaliq: 0,
        elave_ceki: 0,
        elave_ceki_tarifi: 0,
        elave_ceki_total_qiymet: 0,
        extra: "",
        avans: 0,
        extra_fee: 0,
        mehsul_aciqlamasi: "",
        konteyner_nomresi: "",
        yaradilma_tarixi: "",
        user_id: localStorage.getItem("user_id") || null,
      });
      return;
    }

    const kod = row[4] && row[4].toString().trim();
    const alici = row[6] && row[6].toString().trim();
    if (!isExistingRow && (!kod || !alici)) return;

    const productData = {
      id: row[0], // ID
      konteyner_nomresi: row[1],
      fis: row[3],
      kod: row[4],
      gonderen: row[5],
      alici: row[6],
      elaqe: row[7],
      total_ctn: parseInt(row[8]) || 0,
      sayi: parseInt(row[9]) || 0,
      umumi_ceki: parseFloat(row[10]) || 0,
      umumi_yuklenen: parseFloat(row[11]) || 0,
      total_kub: parseFloat(row[12]) || 0,
      qiymet: parseFloat(row[13]) || 0,
      hesablanma_usulu: row[14],
      total_qiymet: parseFloat(row[15]) || 0,
      odenen: parseFloat(row[16]) || 0,
      qaliq: parseFloat(row[17]) || 0,
      elave_ceki: parseFloat(row[18]) || 0,
      elave_ceki_tarifi: parseFloat(row[19]) || 0,
      elave_ceki_total_qiymet: parseFloat(row[20]) || 0,
      extra: row[21],
      avans: parseFloat(row[22]) || 0,
      extra_fee: parseFloat(row[23]) || 0,
      mehsul_aciqlamasi: row[24],
      yaradilma_tarixi: row[25]
        ? row[25].toString().substring(0, 10)
        : new Date().toISOString().substring(0, 10),
      user_id: localStorage.getItem("user_id") || null,
    };

    allRows.push(productData);
  });

  console.log("Göndəriləcək allRows:", allRows);
  await sendDataToServer(allRows, "save-products");
});


  // Modal mesaj göstərən funksiya
  function showModalMessage(message) {
    const modal = document.getElementById("errorModal");
    const messageBox = document.getElementById("modal-message");
    const closeButton = document.querySelector(".close-modal");

    messageBox.innerText = message;
    modal.style.display = "block";

    closeButton.onclick = function () {
      modal.style.display = "none";
    };

    window.onclick = function (event) {
      if (event.target == modal) {
        modal.style.display = "none";
      }
    };
  }

  // DOM tam yükləndikdən sonra Handsontable-i yaratmaq
  document.addEventListener("DOMContentLoaded", function () {
    createHandsontable();
  });

  // Modal mesaj göstərən funksiya
  function showModalMessage(message) {
    const modal = document.getElementById("errorModal");
    const messageBox = document.getElementById("modal-message");
    const closeButton = document.querySelector(".close-modal");

    messageBox.innerText = message;
    modal.style.display = "block";

    closeButton.onclick = function () {
      modal.style.display = "none";
    };

    window.onclick = function (event) {
      if (event.target == modal) {
        modal.style.display = "none";
      }
    };
  }

  // Cədvəli yarat
  createHandsontable();
});

function showModalMessage(message) {
  const modal = document.getElementById("errorModal");
  const messageBox = document.getElementById("modal-message");
  const closeButton = document.querySelector(".close-modal");

  messageBox.innerText = message;
  modal.style.display = "block";

  closeButton.onclick = function () {
    modal.style.display = "none";
  };

  window.onclick = function (event) {
    if (event.target == modal) {
      modal.style.display = "none";
    }
  };
}

function exportToExcelFromHandsontable(hot, filename = "Mehsullar.xlsx") {
  const XLSX = require("xlsx");
  const fs = require("fs");
  const path = require("path");
  const os = require("os");

  try {
    if (!hot) {
      throw new Error("❌ Handsontable obyekti tapılmadı!");
    }

    const headers = hot.getColHeader(); // 🔥 Header-lər
    const data = hot.getData(); // 🔥 Bütün data

    const aoa = [headers, ...data]; // Header + data

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");

    // Faylın yerləşəcəyi qovluq və ad
    const downloadsFolder = os.homedir() + "/Downloads";
    let filePath = path.join(downloadsFolder, filename);

    // Əgər fayl artıq varsa və açıq ola bilərsə, yeni adla yaz
    if (fs.existsSync(filePath)) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const newFileName = filename.replace(/\.xlsx$/, `_${timestamp}.xlsx`);
      filePath = path.join(downloadsFolder, newFileName);
    }

    XLSX.writeFile(wb, filePath);

    console.log("✅ Excel faylı yazıldı:", filePath);
  } catch (error) {
    console.error("❌ Excel export xətası:", error);
    alert("❌ Excel export zamanı xəta baş verdi:\n" + error.message);
  }
}

document.querySelector(".export_to_excel").addEventListener("click", () => {
  if (typeof hot === "undefined") {
    alert("❌ Handsontable tapılmadı, cədvəl yaradılmayıb!");
    return;
  }

  exportToExcelFromHandsontable(hot, "Mehsullar.xlsx");
});

function exportTableToCSV(filename = "mehsullar.csv") {
  const data = hot.getData(); // Handsontable-dən məlumat
  const headers = hot.getColHeader(); // Başlıqları götürürük
  const csvRows = [];

  // Başlıqları əlavə et
  csvRows.push(headers.map((h) => `"${h}"`).join(","));

  // Data satırlarını əlavə et
  data.forEach((row) => {
    const rowData = row.map((cell) => {
      const clean = (cell || "").toString().replace(/"/g, '""'); // Dırnaq içində və boşluqları təmizlə
      return `"${clean}"`;
    });
    csvRows.push(rowData.join(","));
  });

  // CSV-yə çevir və yüklə
  const csvContent = csvRows.join("\n");
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
}

function exportTableToExcel(filename = "Mehsullar.xlsx") {
  if (typeof XLSX === "undefined" || !XLSX.utils) {
    alert("❌ XLSX kitabxanası yüklənməyib!");
    return;
  }

  const data = hot.getData(); // Handsontable data
  const headers = hot.getColHeader(); // Sütun başlıqları
  const wsData = [headers, ...data];

  const worksheet = XLSX.utils.aoa_to_sheet(wsData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Mehsullar");

  XLSX.writeFile(workbook, filename);
}

document.querySelector(".export_to_csv").addEventListener("click", () => {
  exportTableToCSV("Mehsullar.csv");
});

document.querySelector(".export_to_excel").addEventListener("click", () => {
  exportTableToExcel("Mehsullar.xls");
});
document.getElementById("showAllBtn").addEventListener("click", function () {
  const isShowingAll = limit > 50;

  if (isShowingAll) {
    limit = 50;
    this.innerText = "Hamısını göstər";
  } else {
    limit = 100000000000;
    this.innerText = "Limitli göstər";
  }

  currentPage = 1;
  fetchAndRenderProducts();
});

let currentPage = 1;
let filterField = null;
let filterValue = null;
let limit = 100; // default limit
let limitAll = false;

let allProducts = []; // Bütün məhsullar burada toplanacaq
let pageSize = limit; // Sənin limit dəyərin neçədirsə
let totalProducts = 0;

// Ən başda util funksiyanı əlavə et:
function roundIfNumber(val) {
  const num = Number(val);
  return !isNaN(num) ? Number(num.toFixed(2)) : "";
}

// Əsas funksiyan:
async function fetchAndRenderProducts() {
  let url = `${API}/get-products?page=${currentPage}`;

  if (filterField && filterValue) {
    url += `&filterField=${filterField}&filterValue=${encodeURIComponent(
      filterValue
    )}`;
  }

  if (!limitAll) {
    url += `&limit=${limit}`;
  }

  try {
    const response = await fetch(url);
    const result = await response.json();

    if (!response.ok || !result.products) {
      throw new Error(result.error || "Naməlum server xətası!");
    }

    const products = result.products;
    totalProducts = result.total;

    // YENİ sütun sırası: say və umumi_yuklenen YOXDUR, extra_fee VAR
    const data = products.map((product) => [
      product.id || "",
      product.fis || "",
      product.kod || "",
      product.gonderen || "",
      product.alici || "",
      product.elaqe || "",
      product.total_ctn || "",
      // say və umumi_yuklenen YOXDUR
      roundIfNumber(product.umumi_ceki) || "",
      roundIfNumber(product.total_kub) || "",
      roundIfNumber(product.qiymet) || "",
      product.hesablanma_usulu || "",
      Number(product.total_qiymet)?.toFixed(2) || "",
      Number(product.odenen)?.toFixed(2) || "",
      Number(product.total_qiymet)?.toFixed(2) -
        Number(product.odenen)?.toFixed(2) || "",
      product.elave_ceki || "",
      product.elave_ceki_tarifi || "",
      product.elave_ceki_total_qiymet || "",
      product.extra || "",
      roundIfNumber(product.avans) || "",
      product.extra_fee || 0, // ⬅️ BURADA yeni extra_fee
      product.mehsul_aciqlamasi || "",
      product.konteyner_nomresi || "",
      product.yaradilma_tarixi || new Date().toISOString().split("T")[0],
    ]);

    hot.loadData(data);
    document.getElementById("page-info").innerText = `Səhifə ${currentPage}`;
    updatePaginationButtons(totalProducts);
  } catch (error) {
    console.error("❌ fetchAndRenderProducts error:", error.message);
    showModalMessage("🚫 Məlumatlar yüklənərkən xəta baş verdi!");
  }
  await loadProductStats();
}

async function loadProductStats() {
  try {
    const res = await fetch(`${API}/get-product-stats`);
    const stats = await res.json();

    document.getElementById("totalPrice").innerText = `${stats.total_price} ₼`;
    document.getElementById("totalPaid").innerText = `${stats.total_paid} ₼`;
    document.getElementById("totalDebt").innerText = `${stats.total_debt} ₼`;
  } catch (err) {
    console.error("🚨 Statistik məlumatlar yüklənmədi:", err.message);
    showModalMessage("📉 Statistik məlumatlar alınarkən xəta baş verdi!");
  }
}

loadProductStats();

function updatePaginationButtons(total) {
  document.getElementById("prev-page").disabled = currentPage === 1;
  document.getElementById("next-page").disabled = currentPage * limit >= total;
}

document.getElementById("prev-page").addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    fetchAndRenderProducts();
  }
});

document.getElementById("next-page").addEventListener("click", () => {
  currentPage++;
  fetchAndRenderProducts();
});

// 🔍 Handsontable filter tətbiqi
// createHandsontable funksiyasının SONUNA ƏLAVƏ ET:
hot.updateSettings({
  afterGetColHeader(col, TH) {
    TH.addEventListener("dblclick", () => {
      const colProp = hot.colToProp(col);
      const value = prompt(`Filter for ${colProp}`);
      if (value) {
        filterField = colProp;
        filterValue = value;
        currentPage = 1;
        fetchAndRenderProducts();
      }
    });
  },
});

window.onload = () => {
  fetchAndRenderProducts();
  loadProductStats();
};

async function fetchAndRenderFilteredProducts() {
  if (hot) hot.destroy(); // Mövcud cədvəli sil

  const queryParams = new URLSearchParams();

  // Text field filterləri
  const fieldMap = {
    kod: "filter_kod",
    alici: "filter_alici",
    gonderen: "filter_gonderen",
    employee: "filter_employee",
    elaqe: "filter_elaqe",
    mehsul_aciqlamasi: "filter_mehsul_aciqlamasi",
    konteyner_nomresi: "filter_konteyner",
    yaradilma_tarixi_start: "filter_start",
    yaradilma_tarixi_end: "filter_end",
    min_total_qiymet: "filter_min_total_qiymet",
    max_total_qiymet: "filter_max_total_qiymet",
    min_odenen: "filter_min_odenen",
    max_odenen: "filter_max_odenen",
  };

  Object.entries(fieldMap).forEach(([param, inputId]) => {
    const val = document.getElementById(inputId)?.value?.trim();
    if (val) queryParams.append(param, val);
  });

  try {
    showSpinner();
    const response = await fetch(`${API}/filter-products?${queryParams}`);
    const result = await response.json();
    if (!response.ok || !result.products) throw new Error("Məlumat tapılmadı!");

    renderHandsontableWithData(result.products);
    document.getElementById(
      "page-info"
    ).innerText = `🔎 Nəticə: ${result.products.length}`;
  } catch (err) {
    console.error("❌ Filter error:", err.message);
    toastr.error("📛 Filtr zamanı xəta baş verdi!");
  } finally {
    hideSpinner();
  }
}

function renderHandsontableWithData(products) {
  const container = document.getElementById("excel-like-table");

  const data = products.map((p) => [
    p.id || "",
    p.konteyner_nomresi || "",
    p.container_name || "",
    p.fis || "",
    p.kod || "",
    p.gonderen || "",
    p.alici || "",
    p.elaqe || "",
    p.total_ctn || 0,
    p.sayi || 0,
    parseFloat(p.umumi_ceki) || 0,
    parseFloat(p.umumi_yuklenen) || 0,
    parseFloat(p.total_kub) || 0,
    parseFloat(p.qiymet) || 0,
    p.hesablanma_usulu || "",
    parseFloat(p.total_qiymet) || 0,
    parseFloat(p.odenen) || 0,
    parseFloat(p.total_qiymet) - parseFloat(p.odenen) || 0,
    parseFloat(p.elave_ceki) || 0,
    parseFloat(p.elave_ceki_tarifi) || 0,
    parseFloat(p.elave_ceki_total_qiymet) || 0,
    p.extra || "",
    parseFloat(p.avans) || 0,
    parseFloat(p.extra_fee) || 0,
    p.mehsul_aciqlamasi || "",
    p.yaradilma_tarixi?.toString().substring(0, 10) || "",
  ]);

  hot = new Handsontable(container, {
    data,
    rowHeaders: true,
    colHeaders: [
      "ID",
      "Konteyner №",
      "Konteyner adı", // <== buraya əlavə edildi
      "Fiş",
      "Kod",
      "Göndərən",
      "Alıcı",
      "Əlaqə",
      "Qutu sayı",
      "Say",
      "Çəki",
      "Yüklənən",
      "Kub",
      "Qiymət",
      "Hesablanma",
      "Ümumi",
      "Ödənən",
      "Qalıq",
      "Əlavə çəki",
      "Tarif",
      "Əlavə qiymət",
      "Extra",
      "Avans",
      "Extra Fee",
      "Açıqlama",
      "Tarix",
    ],
    stretchH: "all",
    height: "auto",
    licenseKey: "non-commercial-and-evaluation",
  });

  document.getElementById("save_btn").onclick = async () => {
    const allRows = [];
    hot.getData().forEach((row) => {
      const isExistingRow = !!row[0];
      const isAllEmpty = row
        .slice(1)
        .every((c) => c === "" || c === 0 || c === null);
      if (!isExistingRow && isAllEmpty) return;
      if (isExistingRow && isAllEmpty) {
        allRows.push({ id: row[0], ...boşData() });
        return;
      }

      allRows.push({
        id: row[0],
        konteyner_nomresi: row[1],
        container_name: row[2],
        fis: row[3],
        kod: row[4],
        gonderen: row[5],
        alici: row[6],
        elaqe: row[7],
        total_ctn: parseInt(row[8]) || 0,
        sayi: parseInt(row[9]) || 0,
        umumi_ceki: parseFloat(row[10]) || 0,
        umumi_yuklenen: parseFloat(row[11]) || 0,
        total_kub: parseFloat(row[12]) || 0,
        qiymet: parseFloat(row[13]) || 0,
        hesablanma_usulu: row[14],
        total_qiymet: parseFloat(row[15]) || 0,
        odenen: parseFloat(row[16]) || 0,
        qaliq: parseFloat(row[17]) || 0,
        elave_ceki: parseFloat(row[18]) || 0,
        elave_ceki_tarifi: parseFloat(row[19]) || 0,
        elave_ceki_total_qiymet: parseFloat(row[20]) || 0,
        extra: row[21],
        avans: parseFloat(row[22]) || 0,
        extra_fee: parseFloat(row[23]) || 0,
        mehsul_aciqlamasi: row[24],
        yaradilma_tarixi: row[25]
          ? row[25].toString().substring(0, 10)
          : new Date().toISOString().substring(0, 10),
        user_id: localStorage.getItem("user_id") || null,
      });
    });

    if (allRows.length === 0) {
      toastr.warning("⚠️ Yadda saxlanacaq heç bir sətir yoxdur!");
      return;
    }

    await sendDataToServer(allRows, "save-products");
  };
}

function boşData() {
  return {
    konteyner_nomresi: "",
    container_name: "",
    fis: "",
    kod: "",
    gonderen: "",
    alici: "",
    elaqe: "",
    total_ctn: 0,
    sayi: 0,
    umumi_ceki: 0,
    umumi_yuklenen: 0,
    total_kub: 0,
    qiymet: 0,
    hesablanma_usulu: "",
    total_qiymet: 0,
    odenen: 0,
    qaliq: 0,
    elave_ceki: 0,
    elave_ceki_tarifi: 0,
    elave_ceki_total_qiymet: 0,
    extra: "",
    avans: 0,
    extra_fee: 0,
    mehsul_aciqlamasi: "",
    yaradilma_tarixi: "",
    user_id: localStorage.getItem("user_id") || null,
  };
}

function resetFilters() {
  document.getElementById("filter_kod").value = "";
  document.getElementById("filter_alici").value = "";
  document.getElementById("filter_employee").value = "";
  document.getElementById("filter_konteyner").value = "";
  document.getElementById("filter_start").value = "";
  document.getElementById("filter_end").value = "";
  fetchAndRenderProducts(); // Default bütün məhsulları yüklə
}
