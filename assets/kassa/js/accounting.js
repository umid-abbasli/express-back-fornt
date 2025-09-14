let hot = null;
function formatDate(dateString) {
  if (!dateString) return "";
  // dateString ISO formatdadırsa:
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  // dd.mm.yyyy formatı üçün:
  return `${date.getDate().toString().padStart(2, "0")}.${(date.getMonth()+1).toString().padStart(2, "0")}.${date.getFullYear()}`;
}

async function loadLastMonthContainerStats() {
    try {
      const response = await fetch("http://72.60.37.53:2520/get-last-month-container-products");
      if (!response.ok) throw new Error("Server cavabı düzgün deyil");
      const data = await response.json();
  
      // Statistikanı göstərəcəyik
      document.getElementById("total-price").innerText = data.stats.totalPrice.toFixed(2);
      document.getElementById("total-discount").innerText = data.stats.totalDiscount.toFixed(2);
      document.getElementById("price-difference").innerText = data.stats.difference.toFixed(2);
  
      // Cedvel (Handsontable və ya sadə table)
      const tableContainer = document.getElementById("container-products-table");
      tableContainer.innerHTML = ""; // təmizləyirik
  
      const hot2 = new Handsontable(tableContainer, {
        data: data.products.map((p) => [
            p.konteyner_nomresi,
            new Date(p.konteyner_yaranma_tarixi).toLocaleString('az-AZ'), // 💥 FORMATLADIM
            p.mehsul_adi,
            p.sahibi,
            p.mehsul_kodu,
            p.fis,
            p.qiymet,
            p.sayi,
            p.endirim,
            p.qaliq,
        ]),
        
        colHeaders: [
            "Konteyner nömrəsi",
            "Yaranma tarixi",
            "Məhsul adı",
            "Sahibi",
            "Məhsul kodu",
            "Fiş",
            "Qiymət",
            "Sayı",
            "Endirim",
            "Qalıq"
        ],
        
        rowHeaders: true,
        stretchH: "all",
        height: "auto",
        licenseKey: "non-commercial-and-evaluation",
      });
    } catch (err) {
      console.error("❌ Xəta:", err);
      alert("Xəta baş verdi!");
    }
  }
  
  // Yüklənəndə avtomatik çək
  document.addEventListener("DOMContentLoaded", () => {
    loadLastMonthContainerStats();
  });
  
// ✅ CSV EXPORT (sadə versiya)
document.getElementById("exportCSV").addEventListener("click", function () {
  let csvContent = "";
  const headers = hot.getColHeader();
  csvContent += headers.join(",") + "\n";

  hot.getData().forEach(function (rowArray) {
    let row = rowArray.join(",");
    csvContent += row + "\n";
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.setAttribute("download", "container_data.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// ✅ XLS EXPORT (SheetJS ilə)
document.getElementById("exportXLS").addEventListener("click", function () {
  const data = hot.getData();

  // ✅ HEADER-lar (sonda artıq sütun yoxdur!!)
  const header1 = [
    "NN",
    "CONT GƏLİŞ TARİXİ",
    "CONT KODU AK",
    "CONT NO",
    "CONT ADI",
    "ÖLKƏ/ŞƏHƏR",
    "YIĞILACAQ MƏBLƏĞ",
    "GÖMRÜK XƏRCLƏRİ",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "YOL",
    "",
    "",
    "",
    "ÇƏMİ XƏRCLƏR",
    "MƏNFƏƏT",
  ];

  const header2 = [
    "",
    "",
    "",
    "",
    "",
    "",
    "USD",
    "BANK AZN",
    "",
    "KASSA",
    "QISA İDXAL",
    "",
    "İNSPEKTOR",
    "DEKLO",
    "VERGI",
    "SERTIFIKAT TSAIR",
    "CƏMİ XƏRC",
    "ABŞERON TERMİNAL",
    "GÖMRÜK TERMİNAL",
    "FƏHLƏ SÜRÜCÜ",
    "ÇİN - BƏNDƏR",
    "TURK/NEQ",
    "DEMURAJ VƏ ƏLAVƏ",
    "GÜRCÜ GÖMRÜK",
    "AB LOGISTIKA",
    "Expences",
    "MƏNFƏƏT",
  ];

  const header3 = [
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "HESABDAN",
    "AVANSDAN",
    "NEGD",
    "HESABDAN",
    "AVANSDAN",
    "AZN",
    "AZN",
    "AZN",
    "AZN",
    "USD",
    "USD",
    "USD",
    "USD",
    "USD",
    "USD",
    "USD",
    "USD",
    "USD",
    "",
    "",
  ];

  const ws_data = [header1, header2, header3, ...data];

  const merges = [
    { s: { r: 0, c: 0 }, e: { r: 2, c: 0 } },
    { s: { r: 0, c: 1 }, e: { r: 2, c: 1 } },
    { s: { r: 0, c: 2 }, e: { r: 2, c: 2 } },
    { s: { r: 0, c: 3 }, e: { r: 2, c: 3 } },
    { s: { r: 0, c: 4 }, e: { r: 2, c: 4 } },
    { s: { r: 0, c: 5 }, e: { r: 2, c: 5 } },
    { s: { r: 0, c: 6 }, e: { r: 1, c: 6 } },
    { s: { r: 0, c: 7 }, e: { r: 0, c: 20 } },
    { s: { r: 1, c: 7 }, e: { r: 1, c: 8 } },
    { s: { r: 1, c: 9 }, e: { r: 2, c: 9 } },
    { s: { r: 1, c: 10 }, e: { r: 1, c: 11 } },
    { s: { r: 1, c: 12 }, e: { r: 2, c: 12 } },
    { s: { r: 1, c: 13 }, e: { r: 2, c: 13 } },
    { s: { r: 1, c: 14 }, e: { r: 2, c: 14 } },
    { s: { r: 1, c: 15 }, e: { r: 2, c: 15 } },
    { s: { r: 1, c: 16 }, e: { r: 2, c: 16 } },
    { s: { r: 1, c: 17 }, e: { r: 2, c: 17 } },
    { s: { r: 1, c: 18 }, e: { r: 2, c: 18 } },
    { s: { r: 1, c: 19 }, e: { r: 2, c: 19 } },
    { s: { r: 1, c: 20 }, e: { r: 2, c: 20 } },
    { s: { r: 0, c: 21 }, e: { r: 0, c: 24 } },
    { s: { r: 1, c: 21 }, e: { r: 2, c: 21 } },
    { s: { r: 1, c: 22 }, e: { r: 2, c: 22 } },
    { s: { r: 1, c: 23 }, e: { r: 2, c: 23 } },
    { s: { r: 1, c: 24 }, e: { r: 2, c: 24 } },
    { s: { r: 0, c: 25 }, e: { r: 2, c: 25 } },
    { s: { r: 0, c: 26 }, e: { r: 2, c: 26 } },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(ws_data);

  ws["!merges"] = merges;

  // ✅ Sütun genişlikləri
  ws["!cols"] = Array(27).fill({ wch: 18 });

  // ✅ Başlıqlar üçün style
  const range = XLSX.utils.decode_range(ws["!ref"]);
  for (let R = range.s.r; R <= 2; ++R) {
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cell_address = { c: C, r: R };
      const cell_ref = XLSX.utils.encode_cell(cell_address);
      const cell = ws[cell_ref];
      if (cell) {
        // 🔥 Rəng seçimi
        let bgColor = "BDD7EE"; // əsas mavi
        if (C === 6 || C === 25) {
          bgColor = "00FFCC"; // yaşıl
        } else if (C >= 7 && C <= 24) {
          bgColor = "D9E1F2"; // boz
        }

        // 🔥 Stil
        cell.s = {
          fill: {
            patternType: "solid",
            fgColor: { rgb: bgColor },
            bgColor: { rgb: bgColor },
          },
          border: {
            top: { style: "thin", color: { rgb: "000000" } },
            bottom: { style: "thin", color: { rgb: "000000" } },
            left: { style: "thin", color: { rgb: "000000" } },
            right: { style: "thin", color: { rgb: "000000" } },
          },
          alignment: {
            horizontal: "center",
            vertical: "center",
            wrapText: true,
          },
          font: { bold: true },
        };
      }
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, "Hesabat");
  XLSX.writeFile(wb, "container_data.xlsx");
});

// ✅ Yeni sətr əlavə etmək
document.getElementById("addNewRow").addEventListener("click", function () {
  hot.alter("insert_row", hot.countRows());
});

document.addEventListener("DOMContentLoaded", async function () {
  const container = document.getElementById("accounting-handsontable");

  async function fetchProducts() {
    try {
      const response = await fetch("http://72.60.37.53:2520/get-products");
      if (!response.ok) throw new Error("Məhsulları yükləyə bilmədik!");
      return await response.json();
    } catch (error) {
      console.error("❌ Products fetch xətası:", error);
      return [];
    }
  }

  async function fetchContainers() {
    try {
      const response = await fetch("http://72.60.37.53:2520/get-containers");
      if (!response.ok) throw new Error("Konteynerləri yükləyə bilmədik!");
      return await response.json();
    } catch (error) {
      console.error("❌ Fetch xətası:", error);
      return [];
    }
  }

  async function sendExpensesToServer(data) {
    try {
      const response = await fetch(
        "http://72.60.37.53:2520/save-expenses-container-acca",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expenses: data }),
        }
      );
      const result = await response.json();
      if (response.ok) {
        alert("✅ Xərclər yadda saxlandı!");
      } else {
        alert("❌ Server xətası: " + result.error);
      }
    } catch (error) {
      console.error("❌ Serverə göndərmə xətası:", error);
      alert("❌ Serverə göndərərkən xəta baş verdi.");
    }
  }

  async function createExpensesTable() {
    const containers = await fetchContainers();
    const products = await fetchProducts();

    const data = containers.map((container) => {
      const containerProducts = products.filter(
        (p) => p.konteyner_nomresi === container.container_number
      );
      const totalPrice = containerProducts.reduce(
        (sum, p) => sum + (parseFloat(p.total_qiymet) || 0),
        0
      );

      return [
        container.id || "",
        container.departure_date || "",
        container.konteyner_statusu || "",
        container.container_number || "",
        container.container_name || "",
        container.origin || "",
        totalPrice,
        container.bank_hesabdan || 0,
        container.bank_avansdan || 0,
        container.kassa_nego || 0,
        container.qisa_idxal_hesabdan || 0,
        container.qisa_idxal_avansdan || 0,
        container.inspektor || 0,
        container.deklo || 0,
        container.vergi || 0,
        container.sertifikat_tsair || 0,
        container.cemi_xerc || 0,
        container.absheron_terminal || 0,
        container.gomruk_terminal || 0,
        container.fehle_surucu || 0,
        container.cin_bender || 0,
        container.turk_neq || 0,
        container.demuraj_ve_elave || 0,
        container.gurcu_gomruk || 0,
        container.ab_logistika || 0, // 24
        container.expences || 0, // 25 - bu ÇƏMİ XƏRCLƏR-in datasıdır
        container.menfeet_usd || 0, // 26 - Mənfəət
      ];
    });

    hot = new Handsontable(container, {
      data,
      rowHeaders: true,
      nestedHeaders: [
        [
          { label: "NN", rowspan: 3 },
          { label: "CONT GƏLİŞ TARİXİ", rowspan: 3 },
          { label: "CONT KODU AK", rowspan: 3 },
          { label: "CONT NO", rowspan: 3 },
          { label: "CONT ADI", rowspan: 3 },
          { label: "ÖLKƏ/ŞƏHƏR", rowspan: 3 },
          { label: "YIĞILACAQ MƏBLƏĞ", rowspan: 2 },
          { label: "GÖMRÜK XƏRCLƏRİ", colspan: 14 },
          { label: "YOL", colspan: 4 },
          { label: "ÇƏMİ XƏRCLƏR", rowspan: 3 }, // ✅ Burda Expences gələcək
          { label: "MƏNFƏƏT", rowspan: 3 },
        ],
        [
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "USD" },
          { label: "BANK AZN", colspan: 2 },
          { label: "KASSA" },
          { label: "QISA İDXAL", colspan: 2 },
          { label: "İNSPEKTOR" },
          { label: "DEKLO" },
          { label: "VERGI" },
          { label: "SERTIFIKAT TSAIR" },
          { label: "CƏMİ XƏRC" },
          { label: "ABŞERON TERMİNAL" },
          { label: "GÖMRÜK TERMİNAL" },
          { label: "FƏHLƏ SÜRÜCÜ" },
          { label: "ÇİN - BƏNDƏR" },
          { label: "TURK/NEQ" },
          { label: "DEMURAJ VƏ ƏLAVƏ" },
          { label: "GÜRCÜ GÖMRÜK" },
          { label: "AB LOGISTIKA" },
          { label: "" },
          { label: "" },
        ],
        [
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "" },
          { label: "HESABDAN" },
          { label: "AVANSDAN" },
          { label: "NEGD" },
          { label: "HESABDAN" },
          { label: "AVANSDAN" },
          { label: "AZN" },
          { label: "AZN" },
          { label: "AZN" },
          { label: "AZN" },
          { label: "USD" },
          { label: "USD" },
          { label: "USD" },
          { label: "USD" },
          { label: "USD" },
          { label: "USD" },
          { label: "USD" },
          { label: "USD" },
          { label: "USD" },
          { label: "" },
          { label: "" },
        ],
      ],
      afterChange: function (changes, source) {
        if (!changes) return;
        if (source === "loadData" || source === "autoCalc") return;

        const rowsToUpdate = new Set();
        changes.forEach(([rowIndex]) => {
          if (rowIndex != null) rowsToUpdate.add(rowIndex);
        });

        rowsToUpdate.forEach((rowIndex) =>
          recalculateExpensesAndProfit(rowIndex)
        );
      },

      stretchH: "all",
      height: "auto",
      licenseKey: "non-commercial-and-evaluation",
      contextMenu: true,
      manualColumnResize: true,
      manualRowResize: true,
    });

    document
      .getElementById("save_expenses_btn")
      .addEventListener("click", async () => {
        const allRows = hot.getData().map((row) => ({
          id: row[0],
          inspektor: row[12],
          deklo: row[13],
          vergi: row[14],
          sertifikat_tsair: row[15],
          cemi_xerc: row[16],
          absheron_terminal: row[17],
          gomruk_terminal: row[18],
          fehle_surucu: row[19],
          cin_bender: row[20],
          turk_neq: row[21],
          demuraj_ve_elave: row[22],
          gurcu_gomruk: row[23],
          ab_logistika: row[24],
          expences: row[25],
          menfeet_usd: row[26],
          bank_hesabdan: row[7],
          bank_avansdan: row[8],
          kassa_nego: row[9],
          qisa_idxal_hesabdan: row[10],
          qisa_idxal_avansdan: row[11],
        }));
        await sendExpensesToServer(allRows);
      });
  }

  function recalculateExpensesAndProfit(rowIndex) {
    const row = hot.getDataAtRow(rowIndex);
    const yigim = parseFloat((row[6] + "").replace(/,/g, "")) || 0;

    const expenseFields = [16, 17, 18, 19, 20, 21, 22, 23, 24];

    let expensesTotal = 0;

    expenseFields.forEach((colIdx) => {
      const val = parseFloat((row[colIdx] + "").replace(/,/g, "")) || 0;
      expensesTotal += val;
    });

    const menfeet = yigim - expensesTotal;

    hot.setDataAtCell(rowIndex, 25, expensesTotal, "autoCalc"); // ÇƏMİ XƏRCLƏR
    hot.setDataAtCell(rowIndex, 26, menfeet, "autoCalc"); // Mənfəət
  }

  createExpensesTable();
});
