let MAX_DISCOUNT = 100;

export async function loadConfig() {
  const title = localStorage.getItem("accessTitle");

  if (!title) {
    console.warn("🚫 accessTitle localStorage-da yoxdur!");
    return;
  }

  try {
    const res = await fetch(`http://72.60.37.53:9110/access-user?title=${encodeURIComponent(title)}`);
    const data = await res.json();

    if (Array.isArray(data) && data.length > 0) {
      MAX_DISCOUNT = parseFloat(data[0].endirim_meblegi) || 100;
      console.log("🔥 Access-user'dan MAX_DISCOUNT gəldi:", MAX_DISCOUNT);
    } else {
      console.warn("⚠️ Access məlumatı gəlmədi");
    }
  } catch (err) {
    console.error("❌ Access-user sorğusu uğursuz oldu:", err);
  }
}

export function getMaxDiscount() {
  return MAX_DISCOUNT;
}
