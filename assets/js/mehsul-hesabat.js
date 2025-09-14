document.addEventListener("DOMContentLoaded", async function () {
  const container = document.getElementById("expenses-table");
  let currentPage = 1;
  const limit = 100;
  let hot = null;

  async function fetchProducts() {
    try {
      const response = await fetch(
        `http://72.60.37.53:9110/get-products?page=${currentPage}&limit=${limit}`
      );
      if (!response.ok) throw new Error("Məhsulları yükləyə bilmədik!");
      const result = await response.json();
      return result;
    } catch (error) {
      console.error("❌ Fetch xətası:", error);
      return { products: [], total: 0 };
    }
  }

  async function sendExpensesToServer(data) {
    try {
      const response = await fetch("http://72.60.37.53:9110/save-expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expenses: data }),
      });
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
    if (hot) {
      hot.destroy();
      container.innerHTML = "";
    }

    const { products, total } = await fetchProducts();

    document.getElementById("page-info").innerText = `Səhifə ${currentPage}`;
    document.getElementById("prev-page").disabled = currentPage === 1;
    document.getElementById("next-page").disabled =
      currentPage * limit >= total;

    const data = products.map((product) => [
      product.id || "",
      product.alici || "",
      product.mehsul_aciqlamasi || "",
      product.fis || "",
      product.inspektor || 0,
      product.deklo || 0,
      product.vergi || 0,
      product.sertifikat_tsair || 0,
      product.cemi_xerc || 0,
      product.absheron || 0,
      product.kvtsair || 0,
      product.diger || 0,
      product.umumi_ceki || 0,
      product.total_kub || 0,
      product.qiymet || 0,
      product.sayi || 0,
      product.anbar_qaligi || 0, // 💡 16
      product.total_qiymet || 0, // 💡 17
      product.odenen || 0, // 💡 18
      product.discount || 0, // 💡 19
    ]);

    hot = new Handsontable(container, {
      data,
      rowHeaders: true,
      colHeaders: [
        "ID",
        "Alıcı",
        "Məhsul",
        "Fiş",
        "İnspektor",
        "Deklo",
        "Vergi",
        "Sertifikat və sair",
        "Cəmi xərclər",
        "Abşeron",
        "Kvtsair",
        "Digər",
        "Çəki",
        "Kub",
        "Qiymət",
        "Say",
        "Anbar Qalığı", // ✅ BURADA
        "Cəmi Qiymət",
        "Ödənən Məbləğ",
        "Endirim", // ✅ ƏN SONDA
      ],

      columns: [
        { data: 0, readOnly: true, width: 60 },
        { data: 1, width: 120 },
        { data: 2, width: 180 },
        { data: 3, width: 100 },
        ...Array(16)
          .fill()
          .map((_, i) => ({
            data: i + 4,
            type: "numeric",
            numericFormat: { pattern: "0,0.00" },
            width: 120,
          })),
        {
          data: 20, // `discount`
          type: "numeric",
          numericFormat: { pattern: "0,0.00" },
          width: 120,
        },
      ],

      filters: true,
      dropdownMenu: [
        "filter_by_condition",
        "filter_by_value",
        "filter_action_bar",
      ],
      stretchH: "none",
      height: 900,
      licenseKey: "non-commercial-and-evaluation",
      contextMenu: true,
      manualColumnResize: true,
      manualRowResize: true,
      columnSorting: true,
    });

    document
      .getElementById("save_expenses_btn")
      .addEventListener("click", async () => {
        const allRows = hot.getData().map((row) => ({
          id: row[0],
          alici: row[1],
          mehsul_aciqlamasi: row[2],
          fis: row[3],
          inspektor: row[4],
          deklo: row[5],
          vergi: row[6],
          sertifikat_tsair: row[7],
          cemi_xerc: row[8],
          absheron_terminal: row[9],
          kvtsair: row[10],
          diger: row[11],
          umumi_ceki: row[12],
          total_kub: row[13],
          qiymet: row[14],
          sayi: row[15],
          anbar_qaligi: row[16],
          total_qiymet: row[17],
          odenen: row[18],
          discount: row[19],
        }));

        await sendExpensesToServer(allRows);
      });
  }

  document.getElementById("prev-page").addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      createExpensesTable();
    }
  });

  document.getElementById("next-page").addEventListener("click", () => {
    currentPage++;
    createExpensesTable();
  });

  createExpensesTable();
});
