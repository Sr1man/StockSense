import {
  auth,
  createAccount,
  ensureRegistrationProfile,
  getBusinessProfile,
  getDashboardData,
  getUserProfile,
  logIn,
  logOut,
  resetPassword,
  sendVerificationEmail,
  updateAccountEmail,
  updateAccountNames,
  updateAccountPassword,
  updateBusinessProfile,
  watchAuthState,
} from "../firebase.js";

const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const authDialog = document.querySelector("#auth-dialog");
const authTitle = document.querySelector("#auth-title");
const authSubmit = document.querySelector("#auth-submit");
const authForm = document.querySelector("#auth-form");
const authMessage = document.querySelector("#auth-message");
const passwordInput = authForm.elements.password;
const confirmPasswordInput = authForm.elements.confirmPassword;
const passwordReset = document.querySelector("#password-reset");
const accountStatus = document.querySelector("#account-status");
const mobileAccountStatus = document.querySelector("#mobile-account-status");
const signOutButtons = document.querySelectorAll("[data-auth-signout]");
const displayNameField = document.querySelector("#display-name-field");
const businessNameField = document.querySelector("#business-name-field");
const businessTypeField = document.querySelector("#business-type-field");
const publicHome = document.querySelector("#public-home");
const dashboard = document.querySelector("#application-dashboard");
const siteHeader = document.querySelector(".site-header");
const siteFooter = document.querySelector(".site-footer");
const accountMenuButton = document.querySelector("#account-menu-button");
const accountMenuPanel = document.querySelector("#account-menu-panel");
const mobileSidebarToggle = document.querySelector("#mobile-sidebar-toggle");
const appSidebar = document.querySelector("#app-sidebar");
const appPageTitle = document.querySelector("#app-page-title");

document.querySelector("#current-year").textContent = new Date().getFullYear();

let authMode = "login";

function showAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle("is-error", isError);
}

function friendlyAuthError(error) {
  const messages = {
    "auth/email-already-in-use": "That email address already has an account.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Use a password with at least 6 characters.",
    "auth/requires-recent-login":
      "For security, log out and log in again before changing this information.",
    "auth/email-already-in-use":
      "That email address is already associated with another account.",
    "auth/operation-not-allowed":
      "This account operation is not enabled for the Firebase project.",
    "auth/user-disabled": "This account has been disabled.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "A network error occurred. Check your connection.",
    "permission-denied":
      "Firestore denied the registration records. Check that the deployed security rules allow your account.",
    "not-found":
      "A required Firestore record could not be found.",
    "unavailable":
      "Firestore is temporarily unavailable. Please try again.",
    "failed-precondition":
      "Firestore could not complete the registration. Please try again.",
  };
  return messages[error.code] || error.message || "The request could not be completed.";
}

function setAuthMode(mode) {
  authMode = mode;
  const isRegistration = mode === "register";
  const isReset = mode === "reset";

  authTitle.textContent = isRegistration
    ? "Create an account"
    : isReset
      ? "Reset your password"
      : "Log in";
  authSubmit.textContent = isRegistration
    ? "Create account"
    : isReset
      ? "Send reset email"
      : "Continue";
  passwordInput.autocomplete = isRegistration ? "new-password" : "current-password";
  passwordInput.required = !isReset;
  passwordInput.hidden = isReset;
  passwordInput.closest("label").hidden = isReset;
  confirmPasswordInput.required = isRegistration;
  document.querySelector("#confirm-password-field").hidden = !isRegistration;
  document.querySelector("#password-requirements").hidden = !isRegistration;
  document.querySelector("#password-match-message").hidden = true;
  displayNameField.hidden = !isRegistration;
  businessNameField.hidden = !isRegistration;
  businessTypeField.hidden = !isRegistration;
  authForm.elements.firstName.required = isRegistration;
  authForm.elements.lastName.required = isRegistration;
  authForm.elements.businessName.required = isRegistration;
  authForm.elements.businessType.required = isRegistration;
  passwordReset.hidden = mode !== "login";
  showAuthMessage(
    isReset
      ? "Enter your email address and we’ll send you a password reset link."
      : isRegistration
        ? "Create an account with your email address."
        : "Use your email address and password to continue.",
  );
}

function validatePasswordConfirmation() {
  if (authMode !== "register") return true;
  const password = passwordInput.value;
  const confirmation = confirmPasswordInput.value;
  const message = document.querySelector("#password-match-message");
  message.hidden = false;

  if (password.length > 0 && password.length < 6) {
    message.textContent = "Password must contain at least 6 characters.";
    message.className = "password-match-message is-error";
    return false;
  }
  if (confirmation.length === 0) {
    message.textContent = "Enter your password again to confirm it.";
    message.className = "password-match-message";
    return false;
  }
  if (password !== confirmation) {
    message.textContent = "Passwords do not match.";
    message.className = "password-match-message is-error";
    return false;
  }
  message.textContent = "Passwords match.";
  message.className = "password-match-message is-success";
  return true;
}

passwordInput.addEventListener("input", validatePasswordConfirmation);
confirmPasswordInput.addEventListener("input", validatePasswordConfirmation);

document.querySelectorAll("[data-password-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.parentElement.querySelector("input");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.textContent = show ? "Hide" : "Show";
  });
});

document.querySelector("#registration-business-type").addEventListener("change", (event) => {
  const customField = document.querySelector("#custom-business-type-field");
  const customInput = authForm.elements.customBusinessType;
  const isOther = event.target.value === "Other";
  customField.hidden = !isOther;
  customInput.required = isOther;
  if (!isOther) customInput.value = "";
});

navToggle.addEventListener("click", () => {
  const isOpen = navToggle.getAttribute("aria-expanded") === "true";
  navToggle.setAttribute("aria-expanded", String(!isOpen));
  siteNav.classList.toggle("is-open", !isOpen);
});

siteNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navToggle.setAttribute("aria-expanded", "false");
    siteNav.classList.remove("is-open");
  });
});

document.querySelectorAll("[data-auth-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    setAuthMode(button.dataset.authMode);
    authDialog.showModal();
  });
});

passwordReset.addEventListener("click", () => {
  setAuthMode("reset");
});

document.querySelector("[data-close-dialog]").addEventListener("click", () => {
  authDialog.close();
});

authDialog.addEventListener("click", (event) => {
  if (event.target === authDialog) {
    authDialog.close();
  }
});

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = authForm.elements.email.value.trim();
  const password = passwordInput.value;
  const firstName = authForm.elements.firstName.value.trim();
  const lastName = authForm.elements.lastName.value.trim();
  const displayName = `${firstName} ${lastName}`.trim();
  const businessName = authForm.elements.businessName.value.trim();
  const businessType = authForm.elements.businessType.value;
  const customBusinessType = authForm.elements.customBusinessType.value.trim();

  if (authMode === "register") {
    if (!firstName || !lastName) {
      showAuthMessage("Enter both your first and last name.", true);
      return;
    }
    if (!validatePasswordConfirmation()) {
      showAuthMessage("Please correct your password confirmation.", true);
      return;
    }
    if (!businessType) {
      showAuthMessage("Select a business type.", true);
      return;
    }
    if (businessType === "Other" && !customBusinessType) {
      showAuthMessage("Enter your custom business type.", true);
      return;
    }
  }

  authSubmit.disabled = true;
  showAuthMessage("Please wait…");

  const action =
    authMode === "register"
      ? createAccount(email, password, {
          displayName,
          firstName,
          lastName,
          businessName,
          businessType,
          customBusinessType,
        }).then(async (userCredential) => {
          await sendVerificationEmail(userCredential.user);
          showAuthMessage("Account created. Check your email to verify your address.");
          authDialog.close();
        })
      : authMode === "reset"
        ? resetPassword(email).then(() => {
            showAuthMessage("If an account exists for that email, a reset link has been sent.");
          })
        : logIn(email, password).then(() => {
            authDialog.close();
          });

  action
    .catch((error) => {
      showAuthMessage(friendlyAuthError(error), true);
    })
    .finally(() => {
      authSubmit.disabled = false;
    });
});

signOutButtons.forEach((button) => {
  button.addEventListener("click", () => {
    logOut().catch((error) => {
      accountStatus.textContent = friendlyAuthError(error);
      accountStatus.hidden = false;
    });
  });
});

function setFormStatus(id, message, isError = false) {
  const status = document.querySelector(`#${id}`);
  status.textContent = message;
  status.classList.toggle("is-error", isError);
  status.classList.toggle("is-success", !isError);
}

  function populateSettingsForms(user, profile, business) {
    const nameForm = document.querySelector("#account-name-form");
    nameForm.elements.firstName.value =
        profile?.firstName || (user.displayName || "").split(" ")[0] || "";
    nameForm.elements.lastName.value =
        profile?.lastName || (user.displayName || "").split(" ").slice(1).join(" ") || "";
    document.querySelector("#account-email-form").elements.email.value =
        user.email || profile?.email || "";

      if (!business) {
        const businessForm = document.querySelector("#business-profile-form");
        businessForm.elements.businessName.value = "";
        businessForm.elements.businessType.value = "";
        businessForm.elements.contactEmail.value = "";
        document.querySelector("#settings-custom-business-type-field").hidden = true;
        setFormStatus(
          "business-profile-status",
          "Business profile not found. Existing registration data may need to be completed.",
          true,
        );
        return;
      }
    const businessForm = document.querySelector("#business-profile-form");
    businessForm.elements.businessName.value = business.name || "";
    const knownTypes = [
      "Clothing & Apparel",
      "Shoes & Footwear",
      "Beauty & Cosmetics",
      "Electronics",
      "Grocery & Convenience",
      "Home & Furniture",
      "Sporting Goods",
      "Jewelry & Accessories",
      "General Retail",
    ];
    const savedType = business.type || "";
    const isKnown = knownTypes.includes(savedType);
    businessForm.elements.businessType.value = isKnown ? savedType : savedType ? "Other" : "";
    const customField = document.querySelector("#settings-custom-business-type-field");
    const customInput = businessForm.elements.customBusinessType;
    customField.hidden = isKnown || !savedType;
    customInput.required = !isKnown && Boolean(savedType);
    customInput.value =
      business.customType ||
      (!isKnown && savedType ? savedType : "");

    const isOwner = business.ownerUserId === user.uid;
    Array.from(businessForm.elements).forEach((element) => {
      if (element.tagName === "BUTTON") return;
      element.disabled = !isOwner;
    });
    document.querySelector("#business-profile-save").disabled = !isOwner;
    if (!isOwner) {
      setFormStatus(
        "business-profile-status",
        "Only the business owner can change these details.",
      );
    }
  }

  document.querySelector("#account-name-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const firstName = form.elements.firstName.value.trim();
    const lastName = form.elements.lastName.value.trim();
    if (!firstName || !lastName) {
      setFormStatus("account-name-status", "Enter both first and last name.", true);
      return;
    }

    const submit = form.querySelector("button[type='submit']");
    submit.disabled = true;
    setFormStatus("account-name-status", "Saving…");
    try {
      await updateAccountNames(firstName, lastName);
      document.querySelector("#dashboard-user-name").textContent =
        `${firstName} ${lastName}`;
      document.querySelector("#dashboard-welcome").textContent =
        `Welcome, ${firstName} ${lastName}`;
      document.querySelector("#dashboard-avatar").textContent =
        firstName.charAt(0).toUpperCase();
      setFormStatus("account-name-status", "Name updated successfully.");
    } catch (error) {
      setFormStatus(
        "account-name-status",
        friendlyAuthError(error),
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });

  document.querySelector("#account-email-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const newEmail = form.elements.email.value.trim();
    const currentPassword = form.elements.currentPassword.value;
    if (!newEmail || !currentPassword) {
      setFormStatus(
        "account-email-status",
        "Enter the new email address and your current password.",
        true,
      );
      return;
    }

    const submit = form.querySelector("button[type='submit']");
    submit.disabled = true;
    setFormStatus("account-email-status", "Updating email…");
    try {
      const result = await updateAccountEmail(newEmail, currentPassword);
      form.elements.currentPassword.value = "";
      document.querySelector("#dashboard-user-email").textContent = newEmail;
      setFormStatus(
        "account-email-status",
        result.verificationSent
          ? "Email updated. Firebase sent a verification email."
          : "Email updated, but Firebase could not send a verification email.",
        !result.verificationSent,
      );
    } catch (error) {
      setFormStatus(
        "account-email-status",
        friendlyAuthError(error),
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });

  document.querySelector("#account-password-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const currentPassword = form.elements.currentPassword.value;
    const newPassword = form.elements.newPassword.value;
    if (!currentPassword || newPassword.length < 6) {
      setFormStatus(
        "account-password-status",
        "Enter your current password and a new password of at least 6 characters.",
        true,
      );
      return;
    }

    const submit = form.querySelector("button[type='submit']");
    submit.disabled = true;
    setFormStatus("account-password-status", "Changing password…");
    try {
      await updateAccountPassword(currentPassword, newPassword);
      form.elements.currentPassword.value = "";
      form.elements.newPassword.value = "";
      setFormStatus("account-password-status", "Password changed successfully.");
    } catch (error) {
      setFormStatus(
        "account-password-status",
        friendlyAuthError(error),
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });

  document.querySelector("#settings-business-type").addEventListener("change", (event) => {
    const customField = document.querySelector("#settings-custom-business-type-field");
    const customInput = event.currentTarget.form.elements.customBusinessType;
    const isOther = event.target.value === "Other";
    customField.hidden = !isOther;
    customInput.required = isOther;
    if (!isOther) customInput.value = "";
  });

  document.querySelector("#business-profile-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = form.elements.businessName.value.trim();
    const type = form.elements.businessType.value;
    const customType = form.elements.customBusinessType.value.trim();
    const contactEmail = form.elements.contactEmail.value.trim();

    if (!name) {
      setFormStatus("business-profile-status", "Enter a business name.", true);
      return;
    }
    if (!type) {
      setFormStatus("business-profile-status", "Select a business type.", true);
      return;
    }
    if (type === "Other" && !customType) {
      setFormStatus("business-profile-status", "Enter a custom business type.", true);
      return;
    }
    if (!contactEmail) {
      setFormStatus("business-profile-status", "Enter a business contact email.", true);
      return;
    }

    const submit = form.querySelector("button[type='submit']");
    submit.disabled = true;
    setFormStatus("business-profile-status", "Saving…");
    try {
      const profile = await getUserProfile(auth.currentUser.uid);
      if (!profile?.businessId) throw new Error("Business profile not found.");
      await updateBusinessProfile(profile.businessId, {
        name,
        type,
        customType: type === "Other" ? customType : "",
        contactEmail,
      });
      document.querySelector("#dashboard-business-name").textContent = name;
      setFormStatus("business-profile-status", "Business profile saved successfully.");
    } catch (error) {
      setFormStatus(
        "business-profile-status",
        friendlyAuthError(error),
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });

async function loadDashboard(user) {
  const displayName = user.displayName || "StockSense user";
  document.querySelector("#dashboard-user-name").textContent = displayName;
  document.querySelector("#dashboard-user-email").textContent = user.email || "";
  document.querySelector("#dashboard-avatar").textContent =
    displayName.trim().charAt(0).toUpperCase();
  document.querySelector("#dashboard-welcome").textContent =
    `Welcome, ${displayName}`;
  document.querySelector("#dashboard-verification").textContent =
    user.emailVerified ? "Verified" : "Not verified";
  document.querySelector("#dashboard-verification-badge").textContent =
    user.emailVerified ? "Email verified" : "Email not verified";
  document.querySelector("#dashboard-verification-badge").classList.toggle(
    "is-warning",
    !user.emailVerified,
  );

  try {
    const profile =
      await ensureRegistrationProfile(user) ||
      await getUserProfile(user.uid);
    if (!profile) {
      document.querySelector("#dashboard-business-name").textContent =
        "Profile not found";
      populateSettingsForms(user, null, null);
      return;
    }
    if (!profile.businessId) {
      document.querySelector("#dashboard-business-name").textContent =
        "Business not found";
      populateSettingsForms(user, profile, null);
      showDashboardLoadError();
      return;
    }
    const business = await getBusinessProfile(profile.businessId);
    document.querySelector("#dashboard-business-name").textContent =
      business?.name || "Business not found";
    populateSettingsForms(user, profile, business);
    await loadDashboardData(profile.businessId);
  } catch (error) {
    document.querySelector("#dashboard-business-name").textContent =
      "Unable to load business";
    showDashboardLoadError();
  }
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function loadDashboardData(businessId) {
  try {
    const data = await getDashboardData(businessId);
    document.querySelector("#metric-products").textContent =
      data.counts.products.toLocaleString();
    document.querySelector("#metric-inventory").textContent =
      data.inventoryUnits.toLocaleString();
    document.querySelector("#metric-sales").textContent =
      formatCurrency(data.salesRevenue);
    document.querySelector("#metric-orders").textContent =
      data.counts.purchaseOrders.toLocaleString();
    document.querySelector("#metric-budget").textContent =
      formatCurrency(data.budgetAmount);
    document.querySelector("#metric-recommendations").textContent =
      data.counts.purchasingRecommendations.toLocaleString();
    document.querySelector("#recommendation-state").textContent =
      data.counts.purchasingRecommendations === 0
        ? "No purchasing recommendations have been created."
        : "Recorded recommendations are available.";

    const salesBody = document.querySelector("#recent-sales-body");
    if (data.recentSales.length === 0) {
      salesBody.innerHTML =
        '<tr><td colspan="3" class="table-empty">No sales records have been added.</td></tr>';
      return;
    }

    salesBody.innerHTML = data.recentSales
      .map((sale) => {
        const dateValue = sale.date?.toDate?.() || new Date(sale.date || 0);
        const dateText = Number.isNaN(dateValue.getTime())
          ? "No date"
          : dateValue.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
        const reference = escapeHtml(sale.reference || sale.id);
        return `
          <tr>
            <td>${dateText}</td>
            <td>${reference}</td>
            <td class="align-right">${formatCurrency(Number(sale.total) || 0)}</td>
          </tr>
        `;
      })
      .join("");
  } catch (error) {
    showDashboardLoadError();
  }
}

function showDashboardLoadError() {
  const metricIds = [
    "metric-products",
    "metric-inventory",
    "metric-sales",
    "metric-orders",
    "metric-budget",
    "metric-recommendations",
  ];
  metricIds.forEach((id) => {
    document.querySelector(`#${id}`).textContent = "Unavailable";
  });
  document.querySelector("#recommendation-state").textContent =
    "Unable to load Firestore data.";
  document.querySelector("#recent-sales-body").innerHTML =
    '<tr><td colspan="3" class="table-empty">Unable to load sales records.</td></tr>';
}

document.querySelector("#resend-verification").addEventListener("click", async (event) => {
  if (!auth.currentUser) return;
  event.target.disabled = true;
  try {
    await sendVerificationEmail(auth.currentUser);
    document.querySelector("#dashboard-verification").textContent =
      "Verification email sent";
  } catch (error) {
    document.querySelector("#dashboard-verification").textContent =
      friendlyAuthError(error);
  } finally {
    event.target.disabled = false;
  }
});

accountMenuButton.addEventListener("click", () => {
  const isOpen = accountMenuButton.getAttribute("aria-expanded") === "true";
  accountMenuButton.setAttribute("aria-expanded", String(!isOpen));
  accountMenuPanel.hidden = isOpen;
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".account-menu")) {
    accountMenuButton.setAttribute("aria-expanded", "false");
    accountMenuPanel.hidden = true;
  }
});

mobileSidebarToggle.addEventListener("click", () => {
  const isOpen = mobileSidebarToggle.getAttribute("aria-expanded") === "true";
  mobileSidebarToggle.setAttribute("aria-expanded", String(!isOpen));
  appSidebar.classList.toggle("is-open", !isOpen);
});

document.querySelectorAll("[data-app-page]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-app-page]").forEach((item) => {
      item.classList.toggle("is-active", item === button);
    });

    appPageTitle.textContent = button.dataset.appTitle;
    const overviewPage = document.querySelector("#overview-page");
    const comingSoonPage = document.querySelector("#coming-soon-page");
    const settingsPage = document.querySelector("#settings-page");

    if (button.dataset.appPage === "overview") {
      overviewPage.hidden = false;
      comingSoonPage.hidden = true;
      settingsPage.hidden = true;
    } else if (button.dataset.appPage === "settings") {
      overviewPage.hidden = true;
      comingSoonPage.hidden = true;
      settingsPage.hidden = false;
      if (auth.currentUser) loadDashboard(auth.currentUser);
    } else {
      overviewPage.hidden = true;
      comingSoonPage.hidden = false;
      settingsPage.hidden = true;
      document.querySelector("#coming-soon-title").textContent =
        `${button.dataset.appTitle} is coming soon`;
    }

    appSidebar.classList.remove("is-open");
    mobileSidebarToggle.setAttribute("aria-expanded", "false");
  });
});

document.querySelector("[data-return-overview]").addEventListener("click", () => {
  document.querySelector('[data-app-page="overview"]').click();
});

watchAuthState(auth, (user) => {
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.hidden = Boolean(user);
  });
  signOutButtons.forEach((button) => {
    button.hidden = !user;
  });
  publicHome.hidden = Boolean(user);
  dashboard.hidden = !user;
  siteHeader.hidden = Boolean(user);
  siteFooter.hidden = Boolean(user);
  document.body.classList.toggle("app-is-active", Boolean(user));
  document.querySelector("#platform").hidden = Boolean(user);
  document.querySelector("#about").hidden = Boolean(user);

  if (user) {
    loadDashboard(user);
  }

  const status = user
    ? `${user.email}${user.emailVerified ? "" : " · email not verified"}`
    : "";
  accountStatus.textContent = status;
  accountStatus.hidden = !user;
  mobileAccountStatus.textContent = status;
  mobileAccountStatus.hidden = !user;
  },
  (error) => {
    accountStatus.textContent = error.message;
    accountStatus.hidden = false;
  },
);
