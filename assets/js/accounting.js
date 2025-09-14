// ✅ Tam, təmizlənmiş və override dəyərləri qoruyan Handsontable kodu

// 2️⃣ Butonları götür

let hot;


if (!localStorage.getItem("appPort")) {
  localStorage.setItem("appPort", "2540");
}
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

const defaultPort = "2540";
const currentPort = localStorage.getItem("appPort") || defaultPort;
const API = `http://72.60.37.53:${currentPort}`;

// DOM yükləndikdə işləyəcək
document.addEventListener("DOMContentLoaded", async function () {
  const container = document.getElementById("accounting-handsontable");
  const manualOverride = {}; // Manual dəyişiklikləri izlə
  function clean(value) {
    if (typeof value === "string") {
      return parseFloat(value.replace(/,/g, "").trim()) || 0;
    }
    return parseFloat(value) || 0;
  }

  async function fetchProducts() {
    try {
      const response = await fetch(
        `http://72.60.37.53:${currentPort}/get-products`
      );
      if (!response.ok) throw new Error("Məhsullar yüklənə bilmədi");
      return await response.json();
    } catch (error) {
      console.error("❌ Products fetch xətası:", error);
      return [];
    }
  }

  async function fetchContainers() {
    try {
      const response = await fetch(
        `http://72.60.37.53:${currentPort}/get-accounting-containers`
      );
      if (!response.ok) throw new Error("Konteynerlər yüklənə bilmədi");
      return await response.json();
    } catch (error) {
      console.error("❌ Fetch xətası:", error);
      return [];
    }
  }

  async function sendExpensesToServer(data) {
    try {
      const response = await fetch(
        `http://72.60.37.53:${currentPort}/save-expenses-container-acca`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expenses: data }),
        }
      );
      const result = await response.json();
      if (response.ok) {
        showSuccess("Xərclər yadda saxlandı!");
        // Обновляем страницу после успешного POST запроса
        setTimeout(() => {
          location.reload();
        }, 1500);
      } else {
        showError("Server xətası: " + result.error);
      }
    } catch (error) {
      console.error("❌ Serverə göndərmə xətası:", error);
      showError("Serverə göndərərkən xəta baş verdi.");
    }
  }

  function recalculateExpensesAndProfit(rowIndex) {
    const row = hot.getDataAtRow(rowIndex);
    const yigim = parseFloat((row[6] + "").replace(/,/g, "")) || 0;
    const exchangeRate = 0.5882;

    const aznIndexes = [7, 8, 9, 10, 11, 12, 13, 14, 15];
    const usdIndexes = [17, 18, 19, 20, 21, 22, 23, 24];

    let aznToUsdTotal = 0;
    aznIndexes.forEach((colIdx) => {
      const val = parseFloat((row[colIdx] + "").replace(/,/g, "")) || 0;
      aznToUsdTotal += val * exchangeRate;
    });

    let usdTotal = 0;
    usdIndexes.forEach((colIdx) => {
      const val = parseFloat((row[colIdx] + "").replace(/,/g, "")) || 0;
      usdTotal += val;
    });

    if (!manualOverride[rowIndex]) {
      hot.setDataAtCell(rowIndex, 16, aznToUsdTotal.toFixed(2), "autoCalc");
    }

    const cemGomrukXerc = manualOverride[rowIndex]
      ? parseFloat((row[16] + "").replace(/,/g, "")) || 0
      : aznToUsdTotal;

    const totalExpense = parseFloat((cemGomrukXerc + usdTotal).toFixed(2));
    const profit = parseFloat((yigim - totalExpense).toFixed(2));

    hot.setDataAtCell(rowIndex, 25, totalExpense.toFixed(2), "autoCalc");
    hot.setDataAtCell(rowIndex, 26, profit, "autoCalc");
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
      container.created_at
        ? new Date(container.created_at).toLocaleDateString("az-AZ", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })
        : "",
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
      "Yaradılma Tarixi",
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

  function updateStats(dataArray) {
    const totalXerc = dataArray.reduce(
      (sum, c) => sum + (parseFloat(c.expences) || 0),
      0
    );
    const totalMenfeet = dataArray.reduce(
      (sum, c) => sum + (parseFloat(c.menfeet_usd) || 0),
      0
    );
    const totalYigim = dataArray.reduce(
      (sum, c) => sum + (parseFloat(c.yigilan_mebleg) || 0),
      0
    );

    const statsEl = document.getElementById("filter-stats");
    if (statsEl) {
      statsEl.innerHTML = `
      ✅ Tapıldı: ${dataArray.length} konteyner |
      💵 Yığılan: ${totalYigim.toLocaleString("en-US", {
        minimumFractionDigits: 2,
      })} USD |
      💸 Xərc: ${totalXerc.toLocaleString("en-US", {
        minimumFractionDigits: 2,
      })} USD |
      💰 Mənfəət: ${totalMenfeet.toLocaleString("en-US", {
        minimumFractionDigits: 2,
      })} USD
    `;
    }
  }

  updateStats(containers);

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

  document
    .getElementById("save_expenses_btn")
    .addEventListener("click", async () => {
      const allRows = hot.getData().map((r) => ({
        id: r[0],
        yigilan_mebleg: clean(r[6]),
        bank_hesabdan: clean(r[7]),
        bank_avansdan: clean(r[8]),
        kassa_nego: clean(r[9]), // 🟡
        qisa_idxal_hesabdan: clean(r[10]),
        qisa_idxal_avansdan: clean(r[11]),
        inspektor: clean(r[12]),
        deklo: clean(r[13]),
        vergi: clean(r[14]),
        sertifikat_tsair: clean(r[15]),
        cemi_xerc: clean(r[16]),
        absheron_terminal: clean(r[17]),
        gomruk_terminal: clean(r[18]),
        fehle_surucu: clean(r[19]),
        cin_bender: clean(r[20]),
        turk_neq: clean(r[21]),
        demuraj_ve_elave: clean(r[22]),
        gurcu_gomruk: clean(r[23]),
        ab_logistika: clean(r[24]),
        expences: clean(r[25]),
        menfeet_usd: clean(r[26]),
        kassa_negd: clean(r[9]), // 🟢 Əlavə et, əgər DB-də varsa
      }));

      await sendExpensesToServer(allRows);
    });

  // Yeni aşağı handsontable üçün konteyner
  const detailContainer = document.createElement("div");
  detailContainer.id = "container-detail-table";
  detailContainer.style.marginTop = "50px";
  document.body.appendChild(detailContainer);

  window.detailHot = null;

  async function showContainerProducts(containerNumber) {
    console.log("📦 Konteyner seçildi:", containerNumber);

    try {
      const response = await fetch(
        `http://72.60.37.53:${currentPort}/get-container-products/${containerNumber}`
      );
      const rawData = await response.json();

      if (!Array.isArray(rawData)) {
        console.error("❌ Data düzgün array deyil:", rawData);
        return;
      }

      console.log("🔍 Gələn məhsullar:", rawData); // 💥 debug

      // ✅ Statistikaları burda topla
      let totalPrice = 0;
      let totalDiscount = 0;

      rawData.forEach((item) => {
        totalPrice += parseFloat(item.total_qiymet) || 0;
        totalDiscount += parseFloat(item.discount) || 0;
      });

      const difference = totalPrice - totalDiscount;

      document.getElementById("total-price").innerText = totalPrice.toFixed(2);
      document.getElementById("total-discount").innerText =
        totalDiscount.toFixed(2);
      document.getElementById("price-difference").innerText =
        difference.toFixed(2);

      // 🔽 Detal cədvəl
      const selectedKeys = [
        "id",
        "fis",
        "kod",
        "gonderen",
        "alici",
        "elaqe",
        "total_ctn",
        "sayi",
        "anbar_qaligi",
        "umumi_ceki",
        "umumi_yuklenen",
        "total_kub",
        "qiymet",
        "total_qiymet",
        "hesablanma_usulu",
        "mehsul_aciqlamasi",
        "konteyner_nomresi",
        "odenen",
        "mehsul_statusu",
        "discount",
        "yaradilma_tarixi",
      ];

      const headers = selectedKeys.map((key) =>
        key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
      );

      const filteredData = rawData.map((item) =>
        selectedKeys.map((key) => item[key] ?? "")
      );

      const detailContainer = document.getElementById("container-detail-table");

      if (window.detailHot) {
        window.detailHot.updateSettings({
          data: filteredData,
          colHeaders: headers,
        });
        window.detailHot.loadData(filteredData);
      } else {
        window.detailHot = new Handsontable(detailContainer, {
          data: filteredData,
          colHeaders: headers,
          rowHeaders: true,
          filters: true,
          dropdownMenu: true,
          stretchH: "all",
          height: 600,
          licenseKey: "non-commercial-and-evaluation",
          columns: selectedKeys.map(() => ({ type: "text" })),
        });
      }
    } catch (error) {
      console.error("❌ Məhsul detalları alınarkən xəta:", error);
      showError("Konteyner məhsullarını yükləmək mümkün olmadı.");
    }
  }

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

    const limitRaw = document.getElementById("filter_limit").value;
    const limit = parseInt(limitRaw, 10);

    const minYigim = minYigimRaw !== "" ? parseFloat(minYigimRaw) : null;
    const maxYigim = maxYigimRaw !== "" ? parseFloat(maxYigimRaw) : null;
    const minProfit = minProfitRaw !== "" ? parseFloat(minProfitRaw) : null;
    const maxProfit = maxProfitRaw !== "" ? parseFloat(maxProfitRaw) : null;

    const filtered = containers.filter((c) => {
      const dateStr = c.created_at
        ? new Date(c.created_at).toISOString().split("T")[0]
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

    const limitedFiltered =
      isNaN(limit) || limit <= 0 ? filtered : filtered.slice(0, limit);

    const newData = limitedFiltered.map((container) => {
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
        container.created_at
          ? new Date(container.created_at).toLocaleDateString("az-AZ", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })
          : "",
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
    ✅ Tapıldı: ${filtered.length} konteyner, göstərilir: ${
      limitedFiltered.length
    } |
    💵 Yığılan: ${totalYigim.toLocaleString("en-US", {
      minimumFractionDigits: 2,
    })} USD |
    💸 Xərc: ${totalXerc.toLocaleString("en-US", {
      minimumFractionDigits: 2,
    })} USD |
    💰 Mənfəət: ${totalMenfeet.toLocaleString("en-US", {
      minimumFractionDigits: 2,
    })} USD
  `;
  });

  function showMonthlyDiscounts() {
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const monthStart = lastMonth.toISOString().split("T")[0];
    const monthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
      .toISOString()
      .split("T")[0];

    const containerDiscountMap = {};

    products.forEach((p) => {
      const tarixi = new Date(p.yaradilma_tarixi || "");
      const isoDate = tarixi.toISOString().split("T")[0];

      // Tarix keçən ay daxilindədirmi?
      if (isoDate >= monthStart && isoDate <= monthEnd) {
        const containerName = p.konteyner_nomresi;
        const discount = parseFloat(p.discount || 0); // və ya `iskonto_1`

        if (!containerDiscountMap[containerName]) {
          containerDiscountMap[containerName] = 0;
        }

        containerDiscountMap[containerName] += discount;
      }
    });

    // HTML olaraq yaz
    let html = "<h3>📉 Keçən Aya Ait Endirimlər</h3><ul>";
    for (const container in containerDiscountMap) {
      html += `<li><b>${container}:</b> ${containerDiscountMap[
        container
      ].toFixed(2)} USD</li>`;
    }
    html += "</ul>";

    document.getElementById("discounts").innerHTML = html;
  }

  async function showLast6MonthDiscounts() {
    try {
      const response = await fetch(
        `http://72.60.37.53:${currentPort}/api/container-discounts`
      );
      const data = await response.json();

      // 6 ay öncəki tarix
      const today = new Date();
      const sixMonthsAgo = new Date(
        today.getFullYear(),
        today.getMonth() - 1,
        1
      );

      // Sadəcə 6 ay içində yaradılan konteynerləri saxla
      const filtered = data.filter((item) => {
        if (!item.created_at) return false;
        const createdAt = new Date(item.created_at);
        return createdAt >= sixMonthsAgo;
      });

      // Cədvəl datanı hazırla
      const tableData = filtered.map((item) => [
        item.id,
        item.container_number,
        item.container_name,
        item.origin,
        parseFloat(item.yigilan_mebleg || 0),
        parseFloat(item.expences || 0),
        parseFloat(item.menfeet_usd || 0),
        parseFloat(item.endirim || 0).toFixed(2),
      ]);

      // Endirimlərin cəmini hesabla və HTML-ə yaz
      const totalDiscount = filtered.reduce((sum, item) => {
        const val = parseFloat(item.endirim || 0);
        return sum + (isNaN(val) ? 0 : val);
      }, 0);

      document.querySelector(".six_month_discount_stats").innerText =
        totalDiscount.toFixed(2) + " USD";

      const container = document.getElementById("last_mounth_discounts");
      container.innerHTML = "";

      new Handsontable(container, {
        data: tableData,
        colHeaders: [
          "ID",
          "Container No",
          "Container Adı",
          "Mənşə",
          "Yığılacaq Məbləğ",
          "Xərc",
          "Mənfəət",
          "Endirim",
        ],
        columns: [
          { type: "text" },
          { type: "text" },
          { type: "text" },
          { type: "text" },
          { type: "numeric", numericFormat: { pattern: "0,0.00" } },
          { type: "numeric", numericFormat: { pattern: "0,0.00" } },
          { type: "numeric", numericFormat: { pattern: "0,0.00" } },
          { type: "numeric", numericFormat: { pattern: "0,0.00" } },
        ],

        stretchH: "all",
        height: "auto",
        filters: true,
        dropdownMenu: true,
        licenseKey: "non-commercial-and-evaluation",
        cells: function (row, col) {
          const cellProperties = {};
          if (col === 7) {
            cellProperties.renderer = function (
              instance,
              td,
              row,
              col,
              prop,
              value,
              cellProps
            ) {
              Handsontable.renderers.TextRenderer.apply(this, arguments);
              if (parseFloat(value) > 0) {
                td.style.background = "#d4fcdc";
                td.style.fontWeight = "bold";
              }
            };
          }
          return cellProperties;
        },
      });
    } catch (error) {
      console.error("Xəta baş verdi:", error);
    }
  }

  showLast6MonthDiscounts();

  // 🟢 Endirim cəmini yeniləyən funksiya
  function updateTotalDiscount(hotInstance) {
    const visibleRows = hotInstance
      .getData()
      .filter((_, idx) =>
        hotInstance.isRowHidden ? !hotInstance.isRowHidden(idx) : true
      );

    const totalDiscount = visibleRows.reduce((sum, row) => {
      const value = parseFloat(row[7]) || 0; // 7-ci sütun: Endirim
      return sum + value;
    }, 0);

    document.querySelector(".container_discount_stats").textContent =
      totalDiscount.toLocaleString("en-US", { minimumFractionDigits: 2 }) +
      " USD";
  }

let hotInstance = null; // global dəyişən

function updateAllDiscountStats(hotInstance) {
  if (!hotInstance) return; // əgər Handsontable hələ hazır deyilsə, çıx

  const visibleRows = hotInstance.getDataAtCol(7); // Endirim sütunu

  let total = 0;
  visibleRows.forEach((val) => {
    const num = parseFloat(val);
    if (!isNaN(num)) total += num;
  });

  document.querySelector(".all_discount_stats").innerText =
    total.toFixed(2) + " USD";
}


async function showContainerDiscountTable() {
  try {
    const response = await fetch(
      `http://72.60.37.53:${currentPort}/api/container-discounts`
    );
    const data = await response.json();

    const tableData = data.map((item) => [
      item.id,
      item.container_number,
      item.container_name,
      item.origin,
      parseFloat(item.yigilan_mebleg || 0),
      parseFloat(item.expences || 0),
      parseFloat(item.menfeet_usd || 0),
      parseFloat(item.endirim || 0).toFixed(2),
    ]);

    // Ümumi endirim cəmini hesabla və yaz (ilk yükləmə üçün)
    const totalDiscount = data.reduce((sum, item) => {
      const val = parseFloat(item.endirim || 0);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
    document.querySelector(".all_discount_stats").innerText =
      totalDiscount.toFixed(2) + " USD";

    const container = document.getElementById("discounts_table");
    container.innerHTML = "";

    hotInstance = new Handsontable(container, {
      data: tableData,
      colHeaders: [
        "ID",
        "Container No",
        "Container Adı",
        "Mənşə",
        "Yığılacaq Məbləğ",
        "Xərc",
        "Mənfəət",
        "Endirim",
      ],
      columns: [
        { type: "text" },
        { type: "text" },
        { type: "text" },
        { type: "text" },
        { type: "numeric", numericFormat: { pattern: "0,0.00" } },
        { type: "numeric", numericFormat: { pattern: "0,0.00" } },
        { type: "numeric", numericFormat: { pattern: "0,0.00" } },
        { type: "numeric", numericFormat: { pattern: "0,0.00" } },
      ],
      stretchH: "all",
      height: "800",
      filters: true,
      dropdownMenu: true,
      licenseKey: "non-commercial-and-evaluation",

      afterChange: () => updateAllDiscountStats(hotInstance),
      afterFilter: () => updateAllDiscountStats(hotInstance),
      afterSort: () => updateAllDiscountStats(hotInstance),

      cells: function (row, col) {
        const cellProperties = {};
        if (col === 7) {
          cellProperties.renderer = function (
            instance,
            td,
            row,
            col,
            prop,
            value,
            cellProps
          ) {
            Handsontable.renderers.TextRenderer.apply(this, arguments);
            if (parseFloat(value) > 0) {
              td.style.background = "#d4fcdc";
              td.style.fontWeight = "bold";
            }
          };
        }
        return cellProperties;
      },
    });

    // İlk yükləmədən sonra da statistikaları yenilə
    updateAllDiscountStats(hotInstance);
  } catch (error) {
    console.error("Xəta baş verdi:", error);
  }
}


  showContainerDiscountTable();

  function exportToExcelFromHandsontable(hot, filename = "Konteynerler.xlsx") {
    if (!hot) {
      showError("Handsontable tapılmadı!");
      return;
    }

    const headers = hot.getColHeader();
    const data = hot.getData();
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
    if (typeof hot === "undefined") {
      showError("Handsontable tapılmadı, cədvəl yaradılmayıb!");
      return;
    }

    const today = new Date();
    const formattedDate = today
      .toLocaleDateString("az-AZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
      .replace(/\./g, "-");

    const fileName = `muhasibatliq-${formattedDate}.xlsx`;
    exportToExcelFromHandsontable(hot, fileName);
  });
});
