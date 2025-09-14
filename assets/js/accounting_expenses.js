let generalHot;


// ✅ Tam, təmizlənmiş və override dəyərləri qoruyan Handsontable kodu
function clean(value) {
  if (typeof value === "string") {
    return parseFloat(value.replace(/,/g, "").trim()) || 0;
  }
  return parseFloat(value) || 0;
}
// DOM yükləndikdə işləyəcək
document.addEventListener("DOMContentLoaded", async function () {
  const container = document.getElementById("expenses");
  const manualOverride = {}; // Manual dəyişiklikləri izlə

  async function fetchProducts() {
    try {
      const response = await fetch("http://72.60.37.53:9110/expenses");
      if (!response.ok) throw new Error("Məhsullar yüklənə bilmədi");
      return await response.json();
    } catch (error) {
      console.error("❌ Products fetch xətası:", error);
      return [];
    }
  }

  async function fetchContainers() {
    try {
      const response = await fetch("http://72.60.37.53:9110/expenses");
      if (!response.ok) throw new Error("Konteynerlər yüklənə bilmədi");
      return await response.json();
    } catch (error) {
      console.error("❌ Fetch xətası:", error);
      return [];
    }
  }

  async function sendExpensesToServer(data) {
    try {
      const response = await fetch("http://72.60.37.53:9110/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expenses: data }),
      });
      const result = await response.json();
      if (response.ok) {
      } else {
      }
    } catch (error) {
      console.error("❌ Serverə göndərmə xətası:", error);
    }
  }

  const containers = await fetchContainers();
  const productsRaw = await fetchProducts();
  const products = Array.isArray(productsRaw)
    ? productsRaw
    : productsRaw.products || [];

  const data = containers.map((container) => {
    const containerProducts = products.filter(
      (p) => p.konteyner_nomresi === container.container_number
    );
    const totalPrice = containerProducts
      .reduce((sum, p) => sum + (parseFloat(p.total_qiymet) || 0), 0)
      .toFixed(0);

    return [
      container.id || "",
      container.container_number || "",
      container.container_name || "",
      container.origin || "",
      container.departure_date || "",
      container.konteyner_statusu || "",
      container.yigilan_mebleg,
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
      container.ab_logistika || 0,
      container.expences || 0,
      container.menfeet_usd || 0,
      "📦 Bax",
    ];
  });

  const hot = new Handsontable(container, {
    data,
    rowHeaders: true,
    colHeaders: [
      "ID",
      "Konteyner Nömrəsi",
      "Konteyner Adı",
      "Ölkə/Şəhər",
      "Gəliş Tarixi",
      "Status",
      "Yığılacaq Məbləğ (USD)",
      "Bank Hesabdan",
      "Bank Avansdan",
      "Kassa Neğd",
      "Qısa İdxal Hesabdan",
      "Qısa İdxal Avansdan",
      "İnspektor",
      "Deklo",
      "Vergi",
      "Sertifikat",
      "Cəmi Gömrük Xərci",
      "Abşeron Terminal",
      "Gömrük Terminal",
      "Fəhlə/Sürücü",
      "Çin - Böndər",
      "Türkiyə Nəqliyyat",
      "Demuraj və Əlavə",
      "Gürcü Gömrük",
      "AB Logistika",
      "Cəmi Xərc (USD)",
      "Mənfəət (USD)",
      "Detalları Bax",
    ],
    columns: [
      ...Array(27).fill({}),
      {
        renderer: function (instance, td) {
          td.innerHTML = '<button class="detail-btn">📦 Bax</button>';
          td.style.textAlign = "center";
        },
      },
    ],
    stretchH: "all",
    height: "auto",
    filters: true,
    dropdownMenu: true,
    licenseKey: "non-commercial-and-evaluation",
    contextMenu: true,
    manualColumnResize: true,
    manualRowResize: true,
    afterOnCellMouseDown: function (event, coords) {
      if (coords.col === 27) {
        const containerNumber = hot.getDataAtCell(coords.row, 1);
        console.log("🛰️ Konteyner seçildi:", containerNumber); // <-- ƏLAVƏ ET
        showContainerProducts(containerNumber);
      }
    },
  });

  hot.updateSettings({
    afterChange: function (changes, source) {
      if (!changes || source === "loadData" || source === "autoCalc") return;

      const monitoredIndexes = [
        6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
      ];
      const rowsToUpdate = new Set();

      changes.forEach(([rowIndex, columnIndex]) => {
        if (rowIndex != null && monitoredIndexes.includes(columnIndex)) {
          if (columnIndex === 16 && source !== "autoCalc") {
            manualOverride[rowIndex] = true;
          }
          rowsToUpdate.add(rowIndex);
        }
      });

      setTimeout(() => {
        rowsToUpdate.forEach((rowIndex) => {
          recalculateExpensesAndProfit(rowIndex);
        });
      }, 1);
    },
  });

  // Yeni aşağı handsontable üçün konteyner
  const detailContainer = document.createElement("div");
  detailContainer.id = "container-detail-table";
  detailContainer.style.marginTop = "50px";
  document.body.appendChild(detailContainer);

  window.detailHot = null;

  document.getElementById("filterBtn").addEventListener("click", () => {
    const num = document
      .getElementById("filter_num")
      .value.trim()
      .toLowerCase();
    const name = document
      .getElementById("filter_name")
      .value.trim()
      .toLowerCase();
    const start = document.getElementById("filter_start").value;
    const end = document.getElementById("filter_end").value;

    const minYigimRaw = document.getElementById("filter_min_yigim").value;
    const maxYigimRaw = document.getElementById("filter_max_yigim").value;
    const minProfitRaw = document.getElementById("filter_min_profit").value;
    const maxProfitRaw = document.getElementById("filter_max_profit").value;

    const minYigim = minYigimRaw !== "" ? parseFloat(minYigimRaw) : null;
    const maxYigim = maxYigimRaw !== "" ? parseFloat(maxYigimRaw) : null;
    const minProfit = minProfitRaw !== "" ? parseFloat(minProfitRaw) : null;
    const maxProfit = maxProfitRaw !== "" ? parseFloat(maxProfitRaw) : null;

    const filtered = containers.filter((c) => {
      const dateStr = c.departure_date
        ? new Date(c.departure_date).toISOString().split("T")[0]
        : "";
      const yigim = parseFloat(c.yigilan_mebleg) || 0;
      const profit = parseFloat(c.menfeet_usd) || 0;

      return (
        (!num || (c.container_number || "").toLowerCase().includes(num)) &&
        (!name || (c.container_name || "").toLowerCase().includes(name)) &&
        (!start || (dateStr && dateStr >= start)) &&
        (!end || (dateStr && dateStr <= end)) &&
        (minYigim === null || yigim >= minYigim) &&
        (maxYigim === null || yigim <= maxYigim) &&
        (minProfit === null || profit >= minProfit) &&
        (maxProfit === null || profit <= maxProfit)
      );
    });

    const newData = filtered.map((container) => {
      const containerProducts = products.filter(
        (p) => p.konteyner_nomresi === container.container_number
      );
      const totalPrice = containerProducts
        .reduce((sum, p) => sum + (parseFloat(p.total_qiymet) || 0), 0)
        .toFixed(0);

      return [
        container.id || "",
        container.container_number || "",
        container.container_name || "",
        container.origin || "",
        container.departure_date || "",
        container.konteyner_statusu || "",
        container.yigilan_mebleg,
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
        container.ab_logistika || 0,
        container.expences || 0,
        container.menfeet_usd || 0,
        "📦 Bax",
      ];
    });

    hot.loadData(newData);
    console.log(products);

    // Statistikalar
    const totalXerc = filtered.reduce(
      (sum, c) => sum + (parseFloat(c.expences) || 0),
      0
    );
    const totalMenfeet = filtered.reduce(
      (sum, c) => sum + (parseFloat(c.menfeet_usd) || 0),
      0
    );
    const totalYigim = filtered.reduce(
      (sum, c) => sum + (parseFloat(c.yigilan_mebleg) || 0),
      0
    );

    document.getElementById("filter-stats").innerHTML = `
    ✅ Tapıldı: <b>${filtered.length}</b> konteyner |
    💵 Yığılan: <b>${totalYigim.toFixed(2)} USD</b> |
    💸 Xərc: <b>${totalXerc.toFixed(2)} USD</b> |
    💰 Mənfəət: <b>${totalMenfeet.toFixed(2)} USD</b>
  `;
  });
});

function formatDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d)) return "";
  const yyyy = d.getFullYear();
  const MM = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${yyyy}-${MM}-${dd} ${hh}:${mm}:${ss}`;
}

document.addEventListener("DOMContentLoaded", async function () {
  const generalExpensesContainer = document.getElementById("general_expenses");

  async function fetchGeneralExpenses() {
    try {
      const response = await fetch("http://72.60.37.53:9110/expenses");
      if (!response.ok) throw new Error("Ümumi xərclər yüklənə bilmədi");
      return await response.json();
    } catch (error) {
      console.error("❌ Ümumi xərclər fetch xətası:", error);
      return [];
    }
  }

  const generalExpenses = await fetchGeneralExpenses();

  const data = generalExpenses.map((item) => [
    item.id || "",
    item.name || "",
    item.category || "",
    item.amount || 0,
    item.description || "",
    formatDate(item.date_time),
    item.recorded_by || "",
  ]);

  generalHot = new Handsontable(generalExpensesContainer, {
    data,
    rowHeaders: true,
    colHeaders: [
      "ID",
      "Xərcin Adı",
      "Kateqoriya",
      "Məbləğ (AZN)",
      "Qeyd",
      "Tarix",
      "Yazan şəxs",
    ],
    columns: [
      {},
      {},
      {},
      { type: "numeric", numericFormat: { pattern: "0,0.00" } },
      {},
      {
        type: "date",
        dateFormat: "YYYY-MM-DD HH:mm:ss",
        correctFormat: true,
      },
      {},
    ],
    stretchH: "all",
    height: "auto",
    licenseKey: "non-commercial-and-evaluation",
    manualColumnResize: true,
    manualRowResize: true,
    filters: true,
    dropdownMenu: true,
  });
  document.querySelector(".create_new_row").addEventListener("click", () => {
    addEmptyRowAtTop(generalHot);
  });

  document
    .getElementById("save_general_expenses_btn")
    .addEventListener("click", async () => {
      console.log("ok");

      const allRows = generalHot.getData().map((r) => ({
        id: r[0],
        name: r[1],
        category: r[2],
        amount: clean(r[3]),
        description: r[4],
        date_time: r[5], // 🔄 Əgər tarix formatlanıbsa, burada orijinalını saxlamaq daha yaxşıdır
        recorded_by: r[6],
      }));

      try {
        const response = await fetch("http://72.60.37.53:9110/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expenses: allRows }),
        });
        const result = await response.json();
        if (response.ok) {
        } else {
        }
      } catch (error) {
        console.error("❌ Serverə göndərmə xətası:", error);
      }
    });

  function exportToExcelFromHandsontable(
    generalExpensesContainer,
    filename = "Konteynerler.xlsx"
  ) {
    if (!generalExpensesContainer) {
      return;
    }

    const headers = generalExpensesContainer.getColHeader();
    const data = generalExpensesContainer.getData();
    const aoa = [headers, ...data];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");

    // Blob ilə faylı yüklə
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    console.log("✅ Excel faylı browserdə endirildi:", filename);
  }

  document.querySelector(".export_to_excel").addEventListener("click", () => {
    if (typeof generalExpensesContainer === "undefined") {
      alert("❌ Handsontable tapılmadı, cədvəl yaradılmayıb!");
      return;
    }

    exportToExcelFromHandsontable(generalHot, "Sirket-xercleri.xlsx");
  });
});

function addEmptyRowAtTop(hotInstance) {
  const colCount = hotInstance.countCols();
  const newEmptyRow = new Array(colCount).fill("");
  const currentData = hotInstance.getData();
  const newData = [newEmptyRow, ...currentData];
  hotInstance.loadData(newData);
}

document.getElementById("filterForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(e.target);
  const filters = Object.fromEntries(formData.entries());

  const res = await fetch("http://72.60.37.53:9110/company-expenses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(filters),
  });

  const data = await res.json();
  console.log("Gələn xərclər:", data);

  const formatted = data.map((item) => [
    item.id || "",
    item.name || "",
    item.category || "",
    item.amount || 0,
    item.description || "",
    formatDate(item.date_time),
    item.recorded_by || "",
  ]);

  generalHot.loadData(formatted);
});
