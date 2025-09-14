import { PROGRAM_TITLE } from "../../env.js";

export async function applyAccessControl() {
  try {
    const res = await fetch(
      `http://72.60.37.53:9110/access?program=${PROGRAM_TITLE}`
    );
    if (!res.ok) throw new Error("Access alınmadı");

    const access = await res.json();

    const moduleList = [
      "products",
      "customers",
      "customers_list",
      "kassa",
      "kassa_emeliyyat",
      "endrim",
      "accounting",
      "sirket_xercleri",
      "containers",
      "container_expenses",
    ];

    for (let mod of moduleList) {
      const selector = `li[data-access='${mod}']`;
      const el = document.querySelector(selector);

      if (!el) continue;

      const accessValue = access[`${mod}_module`];
      const type = access[`access_type_${mod}`];
      const until = access[`access_until_${mod}`];

      if (accessValue == 0 || accessValue === "0" || accessValue === "none") {
        el.style.display = "none";
      } else if (type === "timer" && new Date(until) < new Date()) {
        el.style.display = "none";
      }
    }
  } catch (err) {
    console.error("❌ Access Control xətası:", err);
  }
}
