import {
  auth,
  createAccount,
  getBusinessProfile,
  getUserProfile,
  logIn,
  logOut,
  resetPassword,
  sendVerificationEmail,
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
const passwordReset = document.querySelector("#password-reset");
const accountStatus = document.querySelector("#account-status");
const mobileAccountStatus = document.querySelector("#mobile-account-status");
const signOutButtons = document.querySelectorAll("[data-auth-signout]");
const displayNameField = document.querySelector("#display-name-field");
const businessNameField = document.querySelector("#business-name-field");
const businessTypeField = document.querySelector("#business-type-field");
const publicHome = document.querySelector("#public-home");
const dashboard = document.querySelector("#application-dashboard");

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
    "auth/user-disabled": "This account has been disabled.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "A network error occurred. Check your connection.",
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
  displayNameField.hidden = !isRegistration;
  businessNameField.hidden = !isRegistration;
  businessTypeField.hidden = !isRegistration;
  authForm.elements.displayName.required = isRegistration;
  authForm.elements.businessName.required = isRegistration;
  passwordReset.hidden = mode !== "login";
  showAuthMessage(
    isReset
      ? "Enter your email address and we’ll send you a password reset link."
      : isRegistration
        ? "Create an account with your email address."
        : "Use your email address and password to continue.",
  );
}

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
  const displayName = authForm.elements.displayName.value.trim();
  const businessName = authForm.elements.businessName.value.trim();
  const businessType = authForm.elements.businessType.value;

  authSubmit.disabled = true;
  showAuthMessage("Please wait…");

  const action =
    authMode === "register"
      ? createAccount(email, password, { displayName, businessName, businessType }).then(async (userCredential) => {
          await sendVerificationEmail(userCredential.user);
          showAuthMessage("Account created. Check your email to verify your address.");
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

async function loadDashboard(user) {
  document.querySelector("#dashboard-user-name").textContent =
    user.displayName || "StockSense user";
  document.querySelector("#dashboard-user-email").textContent = user.email || "";
  document.querySelector("#dashboard-verification").textContent =
    user.emailVerified ? "Verified" : "Not verified";

  try {
    const profile = await getUserProfile(user.uid);
    if (!profile) {
      document.querySelector("#dashboard-business-name").textContent =
        "Profile not found";
      return;
    }
    const business = await getBusinessProfile(profile.businessId);
    document.querySelector("#dashboard-business-name").textContent =
      business?.name || "No business selected";
    document.querySelector("#dashboard-business-type").textContent =
      business?.type || "";
  } catch (error) {
    document.querySelector("#dashboard-business-name").textContent =
      "Unable to load business";
  }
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

watchAuthState(auth, (user) => {
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.hidden = Boolean(user);
  });
  signOutButtons.forEach((button) => {
    button.hidden = !user;
  });
  publicHome.hidden = Boolean(user);
  dashboard.hidden = !user;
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
