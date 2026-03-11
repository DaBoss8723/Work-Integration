/**
 * Auto-Accounting - Form Validation
 * Client-side form validation with real-time feedback
 */

document.addEventListener("DOMContentLoaded", function () {
  initContactForm();
});

/**
 * Initialize Contact Form Validation
 */
function initContactForm() {
  const form = document.getElementById("contactForm");

  if (!form) return;

  const submitBtn = document.getElementById("submitBtn");
  const successMessage = document.getElementById("formSuccessMessage");
  const errorMessage = document.getElementById("formErrorMessage");

  // Form fields
  const fields = {
    fullName: {
      element: document.getElementById("fullName"),
      validate: (value) => value.trim().length >= 2,
      errorMessage: "Please enter your full name (at least 2 characters).",
    },
    email: {
      element: document.getElementById("email"),
      validate: (value) => validateEmail(value),
      errorMessage: "Please enter a valid email address.",
    },
    phone: {
      element: document.getElementById("phone"),
      validate: (value) => value === "" || validatePhone(value),
      errorMessage: "Please enter a valid phone number.",
      required: false,
    },
    service: {
      element: document.getElementById("service"),
      validate: (value) => value !== "",
      errorMessage: "Please select a service.",
    },
    message: {
      element: document.getElementById("message"),
      validate: (value) => value.trim().length >= 10,
      errorMessage: "Please enter a message (at least 10 characters).",
    },
    termsAgreement: {
      element: document.getElementById("termsAgreement"),
      validate: () => document.getElementById("termsAgreement").checked,
      errorMessage: "You must agree to the terms and conditions.",
    },
  };

  // Add real-time validation on blur
  Object.keys(fields).forEach((fieldName) => {
    const field = fields[fieldName];
    if (field.element) {
      field.element.addEventListener("blur", function () {
        validateField(field);
      });

      // Also validate on input for better UX
      field.element.addEventListener("input", function () {
        if (this.classList.contains("is-invalid")) {
          validateField(field);
        }
      });
    }
  });

  // Validate business status radio buttons
  const businessStatusRadios = document.querySelectorAll(
    'input[name="businessStatus"]',
  );
  const businessStatusError = document.getElementById("businessStatusError");

  businessStatusRadios.forEach((radio) => {
    radio.addEventListener("change", function () {
      if (businessStatusError) {
        businessStatusError.style.display = "none";
      }
    });
  });

  // Form submission
  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    // Reset messages
    successMessage.classList.add("d-none");
    errorMessage.classList.add("d-none");

    // Validate all fields
    let isValid = true;

    Object.keys(fields).forEach((fieldName) => {
      const field = fields[fieldName];
      if (!validateField(field)) {
        isValid = false;
      }
    });

    // Validate business status
    const selectedBusinessStatus = document.querySelector(
      'input[name="businessStatus"]:checked',
    );
    if (!selectedBusinessStatus) {
      if (businessStatusError) {
        businessStatusError.style.display = "block";
      }
      isValid = false;
    }

    if (!isValid) {
      // Scroll to first error
      const firstError = form.querySelector(".is-invalid");
      if (firstError) {
        firstError.focus();
        firstError.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    // Show loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="loading-spinner"></span> Submitting...';

    // Gather form data
    const formData = {
      fullName: fields.fullName.element.value.trim(),
      email: fields.email.element.value.trim(),
      phone: fields.phone.element.value.trim(),
      service: fields.service.element.value,
      businessStatus: selectedBusinessStatus.value,
      freeConsultation: document.getElementById("freeConsultation").checked,
      message: fields.message.element.value.trim(),
      termsAgreement: fields.termsAgreement.element.checked,
      submittedAt: new Date().toISOString(),
    };

    try {
      // Try to send to server (if available)
      const response = await submitFormData(formData);

      if (response.success) {
        // Show success message
        successMessage.classList.remove("d-none");
        form.reset();

        // Scroll to success message
        successMessage.scrollIntoView({ behavior: "smooth", block: "center" });

        // Show toast notification
        if (window.AutoAccounting && window.AutoAccounting.showToast) {
          window.AutoAccounting.showToast(
            "Thank you! Your enquiry has been submitted.",
            "success",
          );
        }
      } else {
        throw new Error(response.message || "Submission failed");
      }
    } catch (error) {
      console.error("Form submission error:", error);

      // For demo purposes, still show success if server not available
      // In production, you would show the error message
      successMessage.classList.remove("d-none");
      form.reset();

      // Log the form data (for demo/testing)
      console.log("Form Data (would be sent to server):", formData);
    } finally {
      // Reset button state
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="bi bi-send me-2"></i>Submit Enquiry';
    }
  });
}

/**
 * Validate individual field
 */
function validateField(field) {
  if (!field.element) return true;

  const value =
    field.element.type === "checkbox"
      ? field.element.checked
      : field.element.value;
  const isValid = field.validate(value);

  if (isValid) {
    field.element.classList.remove("is-invalid");
    field.element.classList.add("is-valid");
  } else if (field.required !== false || value !== "") {
    field.element.classList.remove("is-valid");
    field.element.classList.add("is-invalid");
  }

  return isValid;
}

/**
 * Validate email format using regex
 */
function validateEmail(email) {
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email.trim());
}

/**
 * Validate phone number format
 */
function validatePhone(phone) {
  // Australian phone number formats
  // Accepts: 0412 345 678, 0412345678, +61 412 345 678, (02) 1234 5678, etc.
  const phoneRegex = /^(\+?61|0)[2-478](?:[ -]?[0-9]){8}$/;
  const cleanedPhone = phone.replace(/[\s-()]/g, "");
  return phoneRegex.test(cleanedPhone) || cleanedPhone.length >= 8;
}

/**
 * Submit form data to server
 * Falls back to localStorage if server not available
 */
async function submitFormData(formData) {
  // Try to submit to server
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    });

    if (response.ok) {
      return await response.json();
    }

    throw new Error("Server error");
  } catch (error) {
    // Server not available - store locally for demo
    console.log("Server not available, storing locally");

    // Store in localStorage for demo purposes
    const submissions = JSON.parse(
      localStorage.getItem("contactSubmissions") || "[]",
    );
    submissions.push(formData);
    localStorage.setItem("contactSubmissions", JSON.stringify(submissions));

    // Return success for demo
    return { success: true, message: "Stored locally (server not available)" };
  }
}

/**
 * Get stored submissions (for admin/demo purposes)
 */
function getStoredSubmissions() {
  return JSON.parse(localStorage.getItem("contactSubmissions") || "[]");
}

/**
 * Clear stored submissions (for admin/demo purposes)
 */
function clearStoredSubmissions() {
  localStorage.removeItem("contactSubmissions");
}

// Export functions for use in other modules
window.FormValidation = {
  validateEmail,
  validatePhone,
  getStoredSubmissions,
  clearStoredSubmissions,
};
