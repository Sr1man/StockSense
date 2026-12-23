import {
  auth,
  createAccount,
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

document.querySelector("#current-year").textContent = new Date().getFullYear();

let authMode = "login";

function showAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle("is-error", isError);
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

  authSubmit.disabled = true;
  showAuthMessage("Please wait…");

  const action =
    authMode === "register"
      ? createAccount(email, password).then(async (userCredential) => {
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
      showAuthMessage(error.message, true);
    })
    .finally(() => {
      authSubmit.disabled = false;
    });
});

signOutButtons.forEach((button) => {
  button.addEventListener("click", () => {
    logOut().catch((error) => {
      accountStatus.textContent = error.message;
      accountStatus.hidden = false;
    });
  });
});

watchAuthState(
auth,
(user) => {
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.hidden = Boolean(user);
  });
  signOutButtons.forEach((button) => {
    button.hidden = !user;
  });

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
