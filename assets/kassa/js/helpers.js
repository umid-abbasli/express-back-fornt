// helpers.js
export async function fetchNewEvrakNo() {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `EVR-${dateStr}-${rand}`;
  }
  
  export function formatCurrency(amount) {
    return parseFloat(amount || 0).toFixed(2) + " ₼";
  }
  
  export function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString("az-AZ");
  }
  
  export function clearInputs(inputIds = []) {
    inputIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
  }
  
  export function showWarning(message) {
    toastr.warning(`⚠️ ${message}`);
  }
  
  export function showSuccess(message) {
    toastr.success(`✅ ${message}`);
  }
  
  export function showError(message) {
    toastr.error(`❌ ${message}`);
  }
  