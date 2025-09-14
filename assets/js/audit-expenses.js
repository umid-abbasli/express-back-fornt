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
    // ✅ Əvvəlki Handsontable varsa sil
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
      product.absheron_terminal || 0,
      product.gomruk_terminal || 0,
      product.fehle_surucu || 0,
      product.cin_bender || 0,
      product.turk_neq || 0,
      product.demuraj_ve_elave || 0,
      product.gurcu_gomruk || 0,
      product.ab_logistika || 0,
      product.expences || 0,
    ]);

    hot = new Handsontable(container, {
      data,
      rowHeaders: true,
      colHeaders: [
        "id",
        "Alıcı",
        "Məhsul açıqlaması",
        "Məhsul Fiş",
        "İnspektor",
        "Deklo",
        "Vergi",
        "Sertifikat/Sair",
        "Cəmi Xərc",
        "Abşeron Terminal",
        "Gömrük Terminal",
        "Fəhlə Sürücü",
        "Çin-Bəndər",
        "Türk/Neq",
        "Demuraj və Əlavə",
        "Gürcü Gömrük",
        "AB.Logistika",
        "Expences",
      ],
      columns: [
        { data: 0, readOnly: true, width: 60 },
        { data: 1, width: 120 },
        { data: 2, width: 180 },
        { data: 3, width: 120 },
        ...Array(14)
          .fill()
          .map((_, i) => ({
            data: i + 4,
            type: "numeric",
            numericFormat: { pattern: "0,0.00" },
            width: 100,
          })),
      ],

      filters: true,
      dropdownMenu: [
        "filter_by_condition",
        "filter_by_value",
        "filter_action_bar",
      ],

      stretchH: "last",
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
          gomruk_terminal: row[10],
          fehle_surucu: row[11],
          cin_bender: row[12],
          turk_neq: row[13],
          demuraj_ve_elave: row[14],
          gurcu_gomruk: row[15],
          ab_logistika: row[16],
          expences: row[17],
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
