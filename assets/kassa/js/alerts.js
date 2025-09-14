// alerts.js
export function showSuccess(message) {
    toastr.success(`✅ ${message}`);
  }
  
  export function showWarning(message) {
    toastr.warning(`⚠️ ${message}`);
  }
  
  export function showError(message) {
    toastr.error(`❌ ${message}`);
  }
  
  export function showInfo(message) {
    toastr.info(`ℹ️ ${message}`);
  }
  