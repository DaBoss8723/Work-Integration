/**
 * Auto-Accounting - Tax Tips Manager
 * Allows website owner to add/edit/delete tax tips
 * Uses localStorage for persistence (can be connected to backend)
 */

document.addEventListener("DOMContentLoaded", function () {
  initTipsManager();
  loadCustomTips();
  checkAdminMode();
});

/**
 * Initialize Tips Manager
 */
function initTipsManager() {
  const addTipBtn = document.getElementById("addTipBtn");
  const saveTipBtn = document.getElementById("saveTipBtn");
  const addTipForm = document.getElementById("addTipForm");

  if (saveTipBtn) {
    saveTipBtn.addEventListener("click", function () {
      saveTip();
    });
  }

  // Enable admin mode with keyboard shortcut (Ctrl + Shift + A)
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey && e.shiftKey && e.key === "A") {
      toggleAdminMode();
    }
  });
}

/**
 * Check and apply admin mode
 */
function checkAdminMode() {
  const isAdmin = localStorage.getItem("autoAccountingAdmin") === "true";
  const addTipBtn = document.getElementById("addTipBtn");

  if (isAdmin && addTipBtn) {
    addTipBtn.classList.remove("d-none");
  }
}

/**
 * Toggle admin mode
 */
function toggleAdminMode() {
  const isAdmin = localStorage.getItem("autoAccountingAdmin") === "true";
  const addTipBtn = document.getElementById("addTipBtn");

  if (isAdmin) {
    localStorage.removeItem("autoAccountingAdmin");
    if (addTipBtn) addTipBtn.classList.add("d-none");
    showToast("Admin mode disabled", "info");
  } else {
    localStorage.setItem("autoAccountingAdmin", "true");
    if (addTipBtn) addTipBtn.classList.remove("d-none");
    showToast("Admin mode enabled! You can now add tips.", "success");
  }
}

/**
 * Load custom tips from storage
 */
function loadCustomTips() {
  const customTips = getCustomTips();
  const customTipsContainer = document.getElementById("customTips");

  if (!customTipsContainer || customTips.length === 0) return;

  // Create header for custom tips section
  let html = `
        <h3 class="text-maroon mt-5 mb-4">
            <i class="bi bi-lightbulb me-2"></i>Additional Tips
        </h3>
        <div class="accordion" id="customTipsAccordion">
    `;

  customTips.forEach((tip, index) => {
    const tipId = `customTip${index}`;
    const categoryBadge = getCategoryBadge(tip.category);

    html += `
            <div class="accordion-item" data-tip-id="${tip.id}">
                <h2 class="accordion-header">
                    <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" 
                            data-bs-target="#${tipId}" aria-expanded="false" aria-controls="${tipId}">
                        <i class="bi bi-question-circle text-gold me-2"></i>
                        ${escapeHtml(tip.question)}
                        ${categoryBadge}
                    </button>
                </h2>
                <div id="${tipId}" class="accordion-collapse collapse" data-bs-parent="#customTipsAccordion">
                    <div class="accordion-body">
                        ${tip.answer}
                        <div class="mt-3 pt-3 border-top d-flex justify-content-between align-items-center">
                            <small class="text-muted">Added: ${formatDate(tip.createdAt)}</small>
                            <button class="btn btn-sm btn-outline-danger admin-only ${localStorage.getItem("autoAccountingAdmin") === "true" ? "" : "d-none"}" 
                                    onclick="deleteTip('${tip.id}')">
                                <i class="bi bi-trash me-1"></i>Delete
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
  });

  html += "</div>";
  customTipsContainer.innerHTML = html;
}

/**
 * Save a new tip
 */
function saveTip() {
  const questionInput = document.getElementById("tipQuestion");
  const answerInput = document.getElementById("tipAnswer");
  const categoryInput = document.getElementById("tipCategory");

  const question = questionInput.value.trim();
  const answer = answerInput.value.trim();
  const category = categoryInput.value;

  // Validate
  if (!question || !answer) {
    showToast("Please fill in both question and answer.", "error");
    return;
  }

  // Create tip object
  const tip = {
    id: generateId(),
    question: question,
    answer: answer,
    category: category,
    createdAt: new Date().toISOString(),
  };

  // Save to storage
  const tips = getCustomTips();
  tips.push(tip);
  saveCustomTips(tips);

  // Close modal
  const modal = bootstrap.Modal.getInstance(
    document.getElementById("addTipModal"),
  );
  if (modal) modal.hide();

  // Clear form
  questionInput.value = "";
  answerInput.value = "";
  categoryInput.value = "general";

  // Reload tips
  loadCustomTips();

  showToast("Tax tip added successfully!", "success");
}

/**
 * Delete a tip
 */
function deleteTip(tipId) {
  if (!confirm("Are you sure you want to delete this tip?")) return;

  const tips = getCustomTips().filter((tip) => tip.id !== tipId);
  saveCustomTips(tips);

  // Reload tips
  loadCustomTips();

  showToast("Tax tip deleted.", "info");
}

/**
 * Get custom tips from storage
 */
function getCustomTips() {
  try {
    return JSON.parse(localStorage.getItem("customTaxTips") || "[]");
  } catch (e) {
    return [];
  }
}

/**
 * Save custom tips to storage
 */
function saveCustomTips(tips) {
  localStorage.setItem("customTaxTips", JSON.stringify(tips));
}

/**
 * Get category badge HTML
 */
function getCategoryBadge(category) {
  const badges = {
    general: '<span class="badge bg-secondary ms-2">General</span>',
    gst: '<span class="badge bg-primary ms-2">GST & BAS</span>',
    deductions: '<span class="badge bg-success ms-2">Deductions</span>',
    business: '<span class="badge bg-info ms-2">Business</span>',
    individual: '<span class="badge bg-warning ms-2">Individual</span>',
  };
  return badges[category] || "";
}

/**
 * Generate unique ID
 */
function generateId() {
  return "tip_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
}

/**
 * Format date for display
 */
function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Show toast notification
 */
function showToast(message, type = "info") {
  if (window.AutoAccounting && window.AutoAccounting.showToast) {
    window.AutoAccounting.showToast(message, type);
  } else {
    alert(message);
  }
}

/**
 * Export/Import functions for backup
 */
function exportTips() {
  const tips = getCustomTips();
  const dataStr = JSON.stringify(tips, null, 2);
  const dataUri =
    "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);

  const exportFileDefaultName = "tax-tips-backup.json";

  const linkElement = document.createElement("a");
  linkElement.setAttribute("href", dataUri);
  linkElement.setAttribute("download", exportFileDefaultName);
  linkElement.click();
}

function importTips(jsonString) {
  try {
    const tips = JSON.parse(jsonString);
    if (Array.isArray(tips)) {
      saveCustomTips(tips);
      loadCustomTips();
      showToast("Tips imported successfully!", "success");
    } else {
      throw new Error("Invalid format");
    }
  } catch (e) {
    showToast("Error importing tips. Please check the file format.", "error");
  }
}

// Expose functions globally for use
window.TipsManager = {
  toggleAdminMode,
  exportTips,
  importTips,
  deleteTip,
};
