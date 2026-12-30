const products = [
    {
        id: "travel-organizers",
        name: "Shoe Travel Pouch Set",
        category: "accessories",
        price: 12500,
        image: "product-images/product-01.jpg",
        imageAlt: "Reusable drawstring shoe travel pouches",
        keywords: "accessories travel shoe storage organizer"
    },
    {
        id: "milano-tote",
        name: "Olive Weekend Duffle",
        category: "bags",
        price: 36000,
        image: "product-images/product-02.jpg",
        imageAlt: "Olive green overnight duffle bag",
        keywords: "bags duffle travel weekend luggage"
    },
    {
        id: "weekend-outfit",
        name: "Blue Polka-Dot Dress",
        category: "clothes",
        price: 42000,
        image: "product-images/product-03.webp",
        imageAlt: "Blue polka-dot short-sleeve dress",
        keywords: "clothing clothes dress blue women fashion"
    },
    {
        id: "gift-edit",
        name: "Shoe Storage Bag Pair",
        category: "accessories",
        price: 9500,
        image: "product-images/product-04.jpg",
        imageAlt: "Black drawstring shoe storage bags",
        keywords: "accessories travel shoe storage"
    },
    {
        id: "weekender-duffle",
        name: "Grey Weekender Duffle",
        category: "bags",
        price: 40000,
        image: "product-images/product-05.jpg",
        imageAlt: "Grey travel duffle bag",
        keywords: "bags duffle travel weekend luggage"
    },
    {
        id: "occasion-bag",
        name: "Everyday Black Backpack",
        category: "bags",
        price: 28000,
        image: "product-images/product-06.webp",
        imageAlt: "Structured black backpack with zip pockets",
        keywords: "bags backpack travel school"
    },
    {
        id: "charcoal-backpack",
        name: "Charcoal Commuter Backpack",
        category: "bags",
        price: 30000,
        image: "product-images/product-07.jpg",
        imageAlt: "Charcoal grey commuter backpack",
        keywords: "bags backpack travel school"
    },
    {
        id: "summer-trousers",
        name: "Taupe Wide-Leg Trousers",
        category: "clothes",
        price: 25000,
        image: "product-images/product-08.png",
        imageAlt: "Taupe wide-leg trousers",
        keywords: "clothing clothes trousers pants fashion"
    },
    {
        id: "cream-trousers",
        name: "Cream Tailored Trousers",
        category: "clothes",
        price: 28000,
        image: "product-images/product-09.png",
        imageAlt: "Cream tailored trousers with sneakers",
        keywords: "clothing clothes trousers pants fashion"
    },
    {
        id: "brown-trousers",
        name: "Brown Straight-Leg Trousers",
        category: "clothes",
        price: 23000,
        image: "product-images/product-10.webp",
        imageAlt: "Brown straight-leg trousers",
        keywords: "clothing clothes trousers pants fashion"
    },
    {
        id: "mens-briefs",
        name: "Men's Briefs 3-Pack",
        category: "clothes",
        price: 14500,
        image: "product-images/product-11.jpg",
        imageAlt: "Packaged men's briefs",
        keywords: "clothing clothes underwear briefs men"
    },
    {
        id: "burgundy-boxers",
        name: "Burgundy Boxer Briefs",
        category: "clothes",
        price: 15500,
        image: "product-images/product-12.png",
        imageAlt: "Burgundy boxer briefs",
        keywords: "clothing clothes underwear boxers men"
    },
    {
        id: "minimal-sneakers",
        name: "White Platform Sneakers",
        category: "shoes",
        price: 38000,
        image: "product-images/product-13.png",
        imageAlt: "White platform sneakers",
        keywords: "shoes footwear sneakers white"
    },
    {
        id: "crystal-sandals",
        name: "Blue-Pattern Statement Sneakers",
        category: "shoes",
        price: 58000,
        image: "product-images/product-14.png",
        imageAlt: "Blue and white patterned statement sneakers",
        keywords: "shoes footwear sneakers patterned"
    },
    {
        id: "contrast-sneakers",
        name: "Black-and-White Court Sneakers",
        category: "shoes",
        price: 52000,
        image: "product-images/product-15.png",
        imageAlt: "Black and white low-top court sneakers",
        keywords: "shoes footwear sneakers black white"
    }
];

const rotatingWord = document.querySelector("[data-rotating-word]");
const wordIndicator = document.querySelector("[data-word-indicator]");

if (rotatingWord && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const words = ["inspires.", "curates.", "distills.", "anchors.", "refines."];
    let wordIndex = 0;

    function showNextWord() {
        window.setTimeout(() => {
            rotatingWord.classList.add("is-changing");
            if (wordIndicator) {
                wordIndicator.classList.add("is-stretching");
            }
            window.setTimeout(() => {
                wordIndex = (wordIndex + 1) % words.length;
                rotatingWord.textContent = words[wordIndex];
                const heading = rotatingWord.closest("h1");
                if (heading) {
                    heading.setAttribute("aria-label", `Style that, ${words[wordIndex]}`);
                }
                if (wordIndicator) {
                    wordIndicator.style.setProperty("--active-word", wordIndex);
                    wordIndicator.classList.add("is-moving");
                    window.setTimeout(() => {
                        wordIndicator.classList.remove("is-moving", "is-stretching");
                    }, 500);
                }
                rotatingWord.classList.remove("is-changing");
                showNextWord();
            }, 240);
        }, 3200);
    }

    showNextWord();
}

const aboutScrollHeadings = Array.from(document.querySelectorAll("[data-about-scroll-heading]"));

if (aboutScrollHeadings.length && "IntersectionObserver" in window) {
    const aboutHeadingObserver = new IntersectionObserver((entries) => {
        const activeEntry = entries
            .filter((entry) => entry.isIntersecting)
            .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)[0];

        if (activeEntry) {
            aboutScrollHeadings.forEach((heading) => {
                heading.classList.toggle("is-current", heading === activeEntry.target);
            });
        }
    }, { rootMargin: "-35% 0px -35% 0px", threshold: 0 });

    aboutScrollHeadings.forEach((heading) => aboutHeadingObserver.observe(heading));
}

const authToggle = document.querySelector("[data-auth-toggle]");
const loginDialog = document.querySelector("[data-login-dialog]");
const loginForm = document.querySelector("[data-login-form]");
const loginNameInput = document.querySelector("#login-name");
const loginEmailInput = document.querySelector("#login-email");
const loginPasswordInput = document.querySelector("#login-password");
const registerNameField = document.querySelector("[data-register-name]");
const authTitle = document.querySelector("#login-title");
const authDescription = document.querySelector("[data-auth-description]");
const authSubmit = document.querySelector("[data-auth-submit]");
const authSubmitLabel = document.querySelector("[data-auth-submit-label]");
const authModeToggle = document.querySelector("[data-auth-mode-toggle]");
const authModePrompt = document.querySelector("[data-auth-mode-prompt]");
const authCredentials = document.querySelector("[data-auth-credentials]");
const authLoginOptions = document.querySelector("[data-auth-login-options]");
const rememberMeInput = document.querySelector("[data-remember-me]");
const passwordToggle = document.querySelector("[data-password-toggle]");
const loginSuccess = document.querySelector("[data-login-success]");
const googleAuthOption = document.querySelector("[data-google-auth-option]");
const loginCodeFields = document.querySelector("[data-login-code-fields]");
const loginCodeInput = document.querySelector("#login-verification-code");
const loginCodeHint = document.querySelector("[data-login-code-hint]");
const registrationCodeResend = document.querySelector("[data-registration-code-resend]");
const loginCodeBack = document.querySelector("[data-login-code-back]");
const authNoticeDialog = document.querySelector("[data-auth-notice-dialog]");
const authNoticeTitle = document.querySelector("[data-auth-notice-title]");
const authNoticeMessage = document.querySelector("[data-auth-notice-message]");
const authNoticeClose = document.querySelector("[data-auth-notice-close]");
const authNoticePrimary = document.querySelector("[data-auth-notice-primary]");
const authSuccessDialog = document.querySelector("[data-auth-success-dialog]");
const authSuccessTitle = document.querySelector("[data-auth-success-title]");
const authSuccessMessage = document.querySelector("[data-auth-success-message]");
const authSuccessEmail = document.querySelector("[data-auth-success-email]");
const authSuccessContinue = document.querySelector("[data-auth-success-continue]");
const firstNameDialog = document.querySelector("[data-first-name-dialog]");
const firstNameForm = document.querySelector("[data-first-name-form]");
const firstNameInput = document.querySelector("#first-name-input");
const firstNameError = document.querySelector("[data-first-name-error]");
const firstNameSubmit = document.querySelector("[data-first-name-submit]");
const profileCompletionDialog = document.querySelector("[data-profile-completion-dialog]");
const profileCompletionLater = document.querySelector("[data-profile-completion-later]");
const profileCompletionContinue = document.querySelector("[data-profile-completion-continue]");
const passwordResetOpen = document.querySelector("[data-password-reset-open]");
const passwordResetDialog = document.querySelector("[data-password-reset-dialog]");
const passwordResetForm = document.querySelector("[data-password-reset-form]");
const passwordResetTitle = document.querySelector("[data-password-reset-title]");
const passwordResetDescription = document.querySelector("[data-password-reset-description]");
const resetEmailFields = document.querySelector("[data-reset-email-fields]");
const resetPasswordFields = document.querySelector("[data-reset-password-fields]");
const resetEmailInput = document.querySelector("#reset-email");
const resetNewPasswordInput = document.querySelector("#reset-new-password");
const resetConfirmPasswordInput = document.querySelector("#reset-confirm-password");
const passwordResetMessage = document.querySelector("[data-password-reset-message]");
const passwordResetSubmit = document.querySelector("[data-password-reset-submit]");
const passwordResetClose = document.querySelector("[data-password-reset-close]");
const emailVerifyDialog = document.querySelector("[data-email-verify-dialog]");
const emailVerifySubmit = document.querySelector("[data-email-verify-submit]");
const emailVerifyCancel = document.querySelector("[data-email-verify-cancel]");
const emailVerifyError = document.querySelector("[data-email-verify-error]");
let authMode = "login";
let currentUser = null;
let currentProfile = null;
let authSuccessAction = "dashboard";
let passwordResetMode = "request";
let pendingVerificationToken = null;
let pendingPasswordResetToken = null;
let pendingRegistrationChallenge = null;
let pendingFirstNameProfile = null;
let authNoticeReturnDialog = null;
let authNoticeAction = null;
const dismissedProfileCompletionThisSession = new Set();
const authRequestHelp = "We couldn't complete that request. Please try again in a moment.";

async function apiFetch(path, options, timeoutMs = 30000) {
    const retryable = (options.method || "GET").toUpperCase() === "GET";
    const maxAttempts = retryable ? 3 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
        try {
            return await fetch(path, Object.assign({}, options, { signal: controller.signal }));
        } catch (error) {
            if (error.name === "AbortError") {
                throw new Error(authRequestHelp);
            }
            if (!(retryable && error instanceof TypeError && attempt + 1 < maxAttempts)) {
                throw error;
            }
        } finally {
            window.clearTimeout(timeoutId);
        }
        await new Promise((resolve) => {
            window.setTimeout(resolve, 250 * (2 ** attempt));
        });
    }
    throw new Error(authRequestHelp);
}

async function authRequest(path, payload) {
    let response;
    try {
        response = await apiFetch(path, {
            method: payload ? "POST" : "GET",
            credentials: "same-origin",
            headers: payload ? { "Content-Type": "application/json" } : {},
            body: payload ? JSON.stringify(payload) : undefined
        });
    } catch (error) {
        if (error instanceof TypeError || error.message === authRequestHelp) {
            throw new Error(authRequestHelp);
        }
        throw error;
    }
    if (!(response.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
        throw new Error(authRequestHelp);
    }
    const result = await response.json();
    if (!response.ok) {
        if (path === "/api/login" && response.status >= 500) {
            throw new Error(authRequestHelp);
        }
        if (
            response.status >= 500
            && (result.error === "The backend API is not configured."
                || result.error === "The backend API is temporarily unavailable.")
        ) {
            throw new Error(authRequestHelp);
        }
        const error = new Error(result.error || "Authentication request failed.");
        error.status = response.status;
        throw error;
    }
    return result;
}

async function profileRequest(payload) {
    let response;
    try {
        response = await apiFetch("/api/profile", {
            method: payload ? "PUT" : "GET",
            credentials: "same-origin",
            headers: payload ? { "Content-Type": "application/json" } : {},
            body: payload ? JSON.stringify(payload) : undefined
        });
    } catch (error) {
        if (error instanceof TypeError) {
            throw new Error(authRequestHelp);
        }
        throw error;
    }
    if (!(response.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
        throw new Error(authRequestHelp);
    }
    const result = await response.json();
    if (!response.ok) {
        const error = new Error(result.error || "Profile request failed.");
        error.status = response.status;
        throw error;
    }
    return result.profile;
}

const profileForm = document.querySelector("[data-profile-form]");
const profileFeedback = document.querySelector("[data-profile-feedback]");
const profileImageInput = document.querySelector("[data-profile-image]");
const settingsAvatar = document.querySelector("[data-settings-avatar]");
const settingsInitial = document.querySelector("[data-settings-initial]");
const profilePhotoCircle = document.querySelector(".profile-photo-circle");
const removeProfileImageButton = document.querySelector("[data-remove-profile-image]");
const removeProfileDialog = document.querySelector("[data-remove-profile-dialog]");
const removeProfileCancel = document.querySelector("[data-remove-profile-cancel]");
const removeProfileConfirm = document.querySelector("[data-remove-profile-confirm]");
const profileEmailSendButton = document.querySelector("[data-profile-email-send]");
const profileEmailCodeFields = document.querySelector("[data-profile-email-code-fields]");
const profileEmailCodeInput = document.querySelector("[data-profile-email-code]");
const profileEmailVerifyButton = document.querySelector("[data-profile-email-verify]");
let pendingProfileImage = "";
let pendingProfileEmailChallenge = "";

function showProfileFeedback(message, isError) {
    if (!profileFeedback) {
        return;
    }
    profileFeedback.textContent = message;
    profileFeedback.classList.toggle("is-error", Boolean(isError));
}

function displayProfile(profile, preserveEmailChange = false) {
    currentProfile = profile;
    if (profileForm) {
        const emailValue = preserveEmailChange
            ? profileForm.elements.namedItem("email").value
            : profile.email || "";
        profileForm.elements.namedItem("name").value = profile.name || "";
        profileForm.elements.namedItem("surname").value = profile.surname || "";
        profileForm.elements.namedItem("email").value = emailValue;
        profileForm.elements.namedItem("phone").value = profile.phone || "";
        profileForm.elements.namedItem("address").value = profile.address || "";
        profileForm.elements.namedItem("gender").value = profile.gender || "";
    }
    if (!preserveEmailChange) {
        pendingProfileEmailChallenge = "";
        if (profileEmailCodeFields) {
            profileEmailCodeFields.hidden = true;
        }
        if (profileEmailCodeInput) {
            profileEmailCodeInput.value = "";
        }
    }
    pendingProfileImage = profile.profile_image || "";
    if (settingsAvatar) {
        settingsAvatar.hidden = !pendingProfileImage;
        if (pendingProfileImage) {
            settingsAvatar.src = pendingProfileImage;
        } else {
            settingsAvatar.removeAttribute("src");
        }
    }
    if (settingsInitial) {
        settingsInitial.textContent = (profile.name || "G").charAt(0).toUpperCase();
        settingsInitial.hidden = Boolean(pendingProfileImage);
    }
    if (removeProfileImageButton) {
        removeProfileImageButton.hidden = !pendingProfileImage;
    }
    if (profilePhotoCircle) {
        profilePhotoCircle.classList.toggle("has-image", Boolean(pendingProfileImage));
        if (pendingProfileImage) {
            profilePhotoCircle.removeAttribute("for");
            profilePhotoCircle.setAttribute("aria-disabled", "true");
        } else {
            profilePhotoCircle.setAttribute("for", "profile-image-input");
            profilePhotoCircle.removeAttribute("aria-disabled");
        }
    }
    const addressSummary = document.querySelector("[data-address-summary]");
    if (addressSummary) {
        addressSummary.textContent = profile.address || "No delivery address saved yet.";
    }
    const securityEmail = document.querySelector("[data-security-email]");
    if (securityEmail) {
        securityEmail.textContent = profile.email || "Not available";
    }
    displayUser(currentUser);
}

async function loadProfile() {
    if (!profileForm) {
        return;
    }
    if (!currentUser) {
        showProfileFeedback("Sign in to view or edit your profile.", true);
        profileForm.querySelectorAll("input, textarea, select, button").forEach((field) => {
            field.disabled = true;
        });
        return;
    }
    try {
        const profile = await profileRequest();
        displayProfile(profile);
        showProfileFeedback("", false);
        return profile;
    } catch (error) {
        showProfileFeedback(error.message, true);
        return null;
    }
}

if (profileForm) {
    profileForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!currentUser) {
            showProfileFeedback("Sign in to save profile changes.", true);
            return;
        }
        const saveButton = profileForm.querySelector("[data-profile-save]");
        saveButton.disabled = true;
        showProfileFeedback("Saving profile...", false);
        try {
            const profile = await profileRequest({
                name: profileForm.elements.namedItem("name").value,
                surname: profileForm.elements.namedItem("surname").value,
                phone: profileForm.elements.namedItem("phone").value,
                address: profileForm.elements.namedItem("address").value,
                gender: profileForm.elements.namedItem("gender").value,
                profile_image: pendingProfileImage
            });
            displayProfile(profile, true);
            showProfileFeedback("Your profile has been saved.", false);
        } catch (error) {
            showProfileFeedback(error.message, true);
        } finally {
            saveButton.disabled = false;
        }
    });
}

if (profileEmailSendButton) {
    profileEmailSendButton.addEventListener("click", async () => {
        const emailInput = profileForm.elements.namedItem("email");
        if (!currentUser) {
            showProfileFeedback("Sign in to change your email address.", true);
            return;
        }
        if (!emailInput.reportValidity()) {
            return;
        }
        const nextEmail = emailInput.value.trim().toLowerCase();
        if (currentProfile && nextEmail === currentProfile.email) {
            showProfileFeedback("That is already your account email.", false);
            return;
        }
        profileEmailSendButton.disabled = true;
        try {
            const result = await authRequest("/api/profile/email", { email: nextEmail });
            pendingProfileEmailChallenge = result.challenge || "";
            profileEmailCodeFields.hidden = !result.requiresVerification;
            if (result.requiresVerification) {
                profileEmailCodeInput.value = "";
                profileEmailCodeInput.focus();
                showProfileFeedback("A verification code was sent to " + result.email + ".", false);
            } else {
                showProfileFeedback("Your account email is unchanged.", false);
            }
        } catch (error) {
            showProfileFeedback(error.message, true);
        } finally {
            profileEmailSendButton.disabled = false;
        }
    });
}

if (profileEmailVerifyButton) {
    profileEmailVerifyButton.addEventListener("click", async () => {
        if (!pendingProfileEmailChallenge) {
            showProfileFeedback("Request a new verification code first.", true);
            return;
        }
        if (!profileEmailCodeInput.reportValidity()) {
            return;
        }
        profileEmailVerifyButton.disabled = true;
        try {
            const result = await authRequest("/api/profile/email/verify", {
                challenge: pendingProfileEmailChallenge,
                code: profileEmailCodeInput.value.trim()
            });
            currentUser.email = result.profile.email;
            displayProfile(result.profile);
            showProfileFeedback("Your verified sign-in email has been updated.", false);
        } catch (error) {
            showProfileFeedback(error.message, true);
        } finally {
            profileEmailVerifyButton.disabled = false;
        }
    });
}

if (profileImageInput) {
    profileImageInput.addEventListener("change", () => {
        const file = profileImageInput.files[0];
        if (!file) {
            return;
        }
        if (file.size > 1_048_576) {
            profileImageInput.value = "";
            showProfileFeedback("Profile images must be 1 MB or smaller.", true);
            return;
        }
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
            profileImageInput.value = "";
            showProfileFeedback("Choose a PNG, JPEG, or WebP image.", true);
            return;
        }
        const reader = new FileReader();
        reader.addEventListener("load", () => {
            if (typeof reader.result !== "string") {
                showProfileFeedback("The selected profile image could not be read.", true);
                return;
            }
            pendingProfileImage = reader.result;
            if (currentProfile) {
                currentProfile = { ...currentProfile, profile_image: pendingProfileImage };
            }
            settingsAvatar.src = pendingProfileImage;
            settingsAvatar.hidden = false;
            settingsInitial.hidden = true;
            removeProfileImageButton.hidden = false;
            if (profilePhotoCircle) {
                profilePhotoCircle.classList.add("has-image");
                profilePhotoCircle.removeAttribute("for");
                profilePhotoCircle.setAttribute("aria-disabled", "true");
            }
            displayUser(currentUser);
            showProfileFeedback("Image selected. Save your profile to keep it.", false);
        });
        reader.addEventListener("error", () => {
            showProfileFeedback("The selected profile image could not be read.", true);
        });
        reader.readAsDataURL(file);
    });
}

if (removeProfileImageButton) {
    removeProfileImageButton.addEventListener("click", () => {
        if (removeProfileDialog && !removeProfileDialog.open) {
            removeProfileDialog.showModal();
        }
    });
}

if (removeProfileCancel) {
    removeProfileCancel.addEventListener("click", () => removeProfileDialog.close());
}

if (removeProfileConfirm) {
    removeProfileConfirm.addEventListener("click", () => {
        pendingProfileImage = "";
        if (currentProfile) {
            currentProfile = { ...currentProfile, profile_image: "" };
        }
        profileImageInput.value = "";
        settingsAvatar.removeAttribute("src");
        settingsAvatar.hidden = true;
        settingsInitial.hidden = false;
        removeProfileImageButton.hidden = true;
        if (profilePhotoCircle) {
            profilePhotoCircle.classList.remove("has-image");
            profilePhotoCircle.setAttribute("for", "profile-image-input");
            profilePhotoCircle.removeAttribute("aria-disabled");
        }
        removeProfileDialog.close();
        displayUser(currentUser);
        showProfileFeedback("Save your profile to remove the photo.", false);
    });
}

function clearAuthError() {
    const error = document.querySelector("[data-auth-error]");
    if (error) {
        error.textContent = "";
        error.hidden = true;
    }
    if (loginSuccess) {
        loginSuccess.textContent = "";
        loginSuccess.hidden = true;
    }
}

function showAuthNotice(title, message, returnDialog, action) {
    if (!authNoticeDialog) {
        window.alert(message);
        return;
    }
    if (returnDialog && returnDialog.open) {
        returnDialog.close();
    }
    authNoticeTitle.textContent = title;
    authNoticeMessage.textContent = message;
    authNoticeReturnDialog = returnDialog || null;
    authNoticeAction = action || null;
    authNoticePrimary.hidden = !action;
    authNoticePrimary.textContent = action === "register" ? "Sign up" : action === "signin" ? "Login" : "";
    if (!authNoticeDialog.open) {
        authNoticeDialog.showModal();
    }
}

function showAuthFailure(error, returnDialog) {
    let title = "We couldn't complete that";
    let action = null;
    const requestFailed = error.message === authRequestHelp;
    if (returnDialog === loginDialog && authMode === "login") {
        const inlineError = loginDialog.querySelector("[data-auth-error]");
        if (inlineError) {
            if (error.status === 401) {
                inlineError.textContent = "That email and password combination isn't correct.";
            } else if (error.status === 403) {
                inlineError.textContent = error.message;
            } else if (error.status === 404) {
                inlineError.textContent = "We couldn't find an account with that email address.";
            } else if (error.status === 429) {
                inlineError.textContent = "Too many sign-in attempts. Please wait a moment and try again.";
            } else if (requestFailed) {
                inlineError.textContent = "Unable to complete sign-in right now. Please try again.";
            } else {
                inlineError.textContent = error.message;
            }
            inlineError.hidden = false;
            return;
        }
    }
    if (error.status === 404) {
        title = returnDialog === passwordResetDialog ? "Email address not found" : "Account not found";
        if (returnDialog === loginDialog || returnDialog === passwordResetDialog) {
            if (returnDialog === passwordResetDialog) {
                loginEmailInput.value = resetEmailInput.value.trim();
            }
            action = "register";
        }
    } else if (error.status === 401) {
        title = authMode === "registration-code" ? "Check your verification code" : "Invalid email or password";
    } else if (error.status === 409) {
        title = "Account already exists";
        action = "signin";
    } else if (error.status === 429) {
        title = "Please wait a moment";
    } else if (requestFailed) {
        title = "Please try again";
    } else if (error.status === 502 || error.status === 503) {
        title = "Email delivery isn't ready";
    } else if (error.status === 403) {
        title = "Verify your email first";
    }
    if (
        (error.status === 429 || error.status === 502 || error.status === 503 || requestFailed)
        && returnDialog === loginDialog
    ) {
        const inlineError = loginDialog.querySelector("[data-auth-error]");
        if (inlineError) {
            inlineError.textContent = error.message;
            inlineError.hidden = false;
            return;
        }
    }
    showAuthNotice(title, error.message, returnDialog, action);
}

function closeAuthNotice(activateAction) {
    authNoticeDialog.close();
    if (activateAction && (authNoticeAction === "register" || authNoticeAction === "signin")) {
        const nextMode = authNoticeAction === "signin" ? "login" : "register";
        setAuthMode(nextMode);
        loginDialog.showModal();
        (nextMode === "register" ? loginNameInput : loginEmailInput).focus();
    } else if (authNoticeReturnDialog) {
        authNoticeReturnDialog.showModal();
    }
    authNoticeReturnDialog = null;
    authNoticeAction = null;
}

if (authNoticeClose) {
    authNoticeClose.addEventListener("click", () => closeAuthNotice(false));
}

if (authNoticePrimary) {
    authNoticePrimary.addEventListener("click", () => closeAuthNotice(true));
}

function displayUser(user) {
    currentUser = user;
    if (!user) {
        currentProfile = null;
    }
    const displayName = user ? user.name : "Guest";
    const displayNameWithEmoji = user ? displayName + " 😎" : "Guest";
    const profileImage = currentProfile && currentProfile.profile_image;
    document.querySelectorAll("[data-user-name], [data-greeting-name]").forEach((nameElement) => {
        nameElement.textContent = displayNameWithEmoji;
    });
    document.querySelectorAll("[data-user-initial]").forEach((initialElement) => {
        initialElement.textContent = displayName.charAt(0).toUpperCase();
        initialElement.hidden = Boolean(profileImage);
    });
    document.querySelectorAll("[data-profile-avatar]").forEach((avatar) => {
        avatar.hidden = !profileImage;
        if (profileImage) {
            avatar.src = profileImage;
        } else {
            avatar.removeAttribute("src");
        }
    });
    const greetingTitle = document.querySelector("[data-greeting-title]");
    if (greetingTitle) {
        greetingTitle.textContent = user
            ? `${translateUi("Welcome")}, ${displayNameWithEmoji}`
            : translateUi("Welcome to Nova Hive");
    }
    if (authToggle) {
        authToggle.textContent = translateUi(user ? "Sign out" : "Sign in");
    }
    const dashboardLogin = document.querySelector("[data-dashboard-login]");
    const dashboardLogout = document.querySelector("[data-logout]");
    if (dashboardLogin) {
        dashboardLogin.hidden = Boolean(user);
    }
    if (dashboardLogout) {
        dashboardLogout.hidden = !user;
    }
}

function showDashboardPage(pageId) {
    const shoppingPage = document.querySelector("#shopping-dashboard");
    const targetPage = pageId === "shopping-dashboard"
        ? shoppingPage
        : document.getElementById(pageId);
    if (!shoppingPage || !targetPage) {
        return;
    }
    shoppingPage.hidden = targetPage !== shoppingPage;
    document.querySelectorAll("[data-dashboard-page]").forEach((page) => {
        page.hidden = page !== targetPage;
    });
}

function setAuthMode(mode) {
    authMode = mode;
    const registering = mode === "register";
    pendingRegistrationChallenge = null;
    authCredentials.hidden = false;
    if (googleAuthOption) {
        googleAuthOption.hidden = false;
    }
    loginCodeFields.hidden = true;
    loginEmailInput.required = true;
    loginPasswordInput.required = true;
    loginNameInput.required = registering;
    loginCodeInput.required = false;
    loginCodeInput.value = "";
    loginCodeFields.querySelector("label").textContent = "Six-digit email verification code";
    loginPasswordInput.type = "password";
    passwordToggle.textContent = "Show";
    passwordToggle.setAttribute("aria-label", "Show password");
    passwordToggle.setAttribute("aria-pressed", "false");
    registrationCodeResend.hidden = true;
    authTitle.textContent = registering ? "Create Your Account" : "Welcome Back!";
    authDescription.textContent = registering
        ? "Create an account to continue your shopping experience."
        : "Sign in to continue your shopping experience.";
    registerNameField.hidden = !registering;
    loginPasswordInput.autocomplete = registering ? "new-password" : "current-password";
    authSubmitLabel.textContent = registering ? "Create Account" : "Login";
    authModePrompt.textContent = registering ? "Already have an account?" : "Don't have an account?";
    authModeToggle.textContent = registering ? "Login" : "Create Account";
    authModeToggle.hidden = false;
    passwordResetOpen.hidden = registering;
    authLoginOptions.hidden = registering;
    clearAuthError();
}

function setRegistrationVerificationMode(challenge, email) {
    authMode = "registration-code";
    pendingRegistrationChallenge = challenge;
    authTitle.textContent = "Verify your email";
    authDescription.textContent = `Enter the six-digit code we sent to ${email}. It expires in 10 minutes.`;
    authCredentials.hidden = true;
    if (googleAuthOption) {
        googleAuthOption.hidden = true;
    }
    loginEmailInput.required = false;
    loginPasswordInput.required = false;
    loginNameInput.required = false;
    loginCodeFields.hidden = false;
    loginCodeInput.required = true;
    loginCodeInput.value = "";
    loginCodeFields.querySelector("label").textContent = "Six-digit email verification code";
    loginCodeHint.textContent = "Check your inbox and spam folder. The code can be used once.";
    registrationCodeResend.hidden = false;
    authSubmitLabel.textContent = "Verify email";
    authModeToggle.hidden = true;
    passwordResetOpen.hidden = true;
    authLoginOptions.hidden = true;
    clearAuthError();
    loginCodeInput.focus();
}

function showAuthSuccess(user, options) {
    if (loginDialog.open) {
        loginDialog.close();
    }
    if (emailVerifyDialog.open) {
        emailVerifyDialog.close();
    }
    if (passwordResetDialog.open) {
        passwordResetDialog.close();
    }
    if (options.requiresVerification) {
        authSuccessTitle.textContent = `Check your inbox, ${user.name}`;
        authSuccessMessage.textContent = `We sent a verification code to ${user.email}. Enter it to activate your account.`;
        authSuccessContinue.textContent = "Back to sign in";
        authSuccessAction = "signin";
    } else if (options.kind === "verification") {
        authSuccessTitle.textContent = `Email verified, ${user.name}`;
        authSuccessMessage.textContent = "Your email is confirmed and you are signed in. Your Nova Hive account is ready.";
        authSuccessContinue.textContent = "Continue to your dashboard";
        authSuccessAction = "dashboard";
    } else if (options.kind === "password-reset") {
        authSuccessTitle.textContent = "Password updated";
        authSuccessMessage.textContent = "Your password was changed successfully. Sign in with your new password to continue.";
        authSuccessContinue.textContent = "Return to sign in";
        authSuccessAction = "signin";
    } else if (options.kind === "register") {
        authSuccessTitle.textContent = `You're all set, ${user.name}`;
        authSuccessMessage.textContent = "Your Nova Hive account has been created successfully. Your sign-in details are ready.";
        authSuccessContinue.textContent = "Continue to your dashboard";
        authSuccessAction = "dashboard";
    } else {
        authSuccessTitle.textContent = `Welcome back, ${user.name}`;
        authSuccessMessage.textContent = "You have signed in successfully. Your Nova Hive account is ready.";
        authSuccessContinue.textContent = "Continue to your dashboard";
        authSuccessAction = "dashboard";
    }
    authSuccessEmail.textContent = user.email;
    if (!authSuccessDialog.open) {
        authSuccessDialog.showModal();
    }
}

function profileCompletionSessionKey(profile) {
    return "novaHiveProfileCompletionDismissed:" + (profile.email || "");
}

function profileCompletionWasDismissed(profile) {
    const key = profileCompletionSessionKey(profile);
    if (dismissedProfileCompletionThisSession.has(key)) {
        return true;
    }
    try {
        return sessionStorage.getItem(key) === "1";
    } catch (error) {
        console.warn("Nova Hive could not read the profile prompt session state.", error);
        return false;
    }
}

function dismissProfileCompletion(profile) {
    const key = profileCompletionSessionKey(profile);
    dismissedProfileCompletionThisSession.add(key);
    try {
        sessionStorage.setItem(key, "1");
    } catch (error) {
        console.warn("Nova Hive could not save the profile prompt session state.", error);
    }
}

function profileNeedsCompletion(profile) {
    return Boolean(profile) && ["surname", "phone", "address", "gender", "profile_image"]
        .some((field) => typeof profile[field] !== "string" || !profile[field].trim());
}

function showUsernamePrompt(profile) {
    if (!firstNameDialog || !firstNameForm) {
        return;
    }
    pendingFirstNameProfile = profile;
    firstNameInput.value = "";
    firstNameError.textContent = "";
    firstNameError.hidden = true;
    if (loginDialog && loginDialog.open) {
        loginDialog.close();
    }
    firstNameDialog.showModal();
    firstNameInput.focus();
}

function closeAuthDialog(dialog, onClosed) {
    if (!dialog || !dialog.open || dialog.classList.contains("is-closing")) {
        return;
    }
    dialog.classList.add("is-closing");
    window.setTimeout(() => {
        dialog.classList.remove("is-closing");
        dialog.close();
        if (onClosed) {
            onClosed();
        }
    }, 140);
}

function showProfileCompletionPrompt(profile) {
    if (
        !profileCompletionDialog ||
        !profileNeedsCompletion(profile) ||
        profileCompletionWasDismissed(profile)
    ) {
        return;
    }
    if (!profileCompletionDialog.open) {
        profileCompletionDialog.showModal();
    }
}

function handlePostLoginProfile(profile) {
    if (!profile || typeof profile.name !== "string" || !profile.name.trim()) {
        showUsernamePrompt(profile);
        return;
    }
    showProfileCompletionPrompt(profile);
}

function setPasswordResetMode(mode, token) {
    passwordResetMode = mode;
    pendingPasswordResetToken = token || null;
    const completing = mode === "complete";
    passwordResetTitle.textContent = completing ? "Choose a new password" : "Reset your password";
    passwordResetDescription.textContent = completing
        ? "Choose a strong password you have not used for this account before."
        : "Enter your account email and we’ll send you a secure reset link.";
    resetEmailFields.hidden = completing;
    resetEmailInput.required = !completing;
    resetPasswordFields.hidden = !completing;
    resetNewPasswordInput.required = completing;
    resetConfirmPasswordInput.required = completing;
    passwordResetSubmit.textContent = completing ? "Update password" : "Send reset link";
    passwordResetMessage.hidden = true;
    passwordResetMessage.textContent = "";
    passwordResetMessage.classList.remove("is-success");
}

function showPasswordResetMessage(message, isSuccess) {
    passwordResetMessage.textContent = message;
    passwordResetMessage.classList.toggle("is-success", isSuccess);
    passwordResetMessage.hidden = false;
}

function removeAuthTokenFromAddress() {
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
}

async function signOut(redirect) {
    try {
        await authRequest("/api/logout", {});
        displayUser(null);
        if (redirect) {
            window.location.href = "index.html";
        }
    } catch (error) {
        showAuthFailure(error);
    }
}

function openLoginDialog() {
    if (!loginDialog) {
        window.location.href = "index.html?auth=1";
        return;
    }
    if (!loginDialog.open) {
        loginDialog.showModal();
    }
    (authMode === "registration-code" ? loginCodeInput : loginEmailInput).focus();
}

if (authToggle) {
    authToggle.addEventListener("click", () => {
        if (currentUser) {
            signOut(false);
            return;
        }
        openLoginDialog();
    });
}

document.querySelectorAll("[data-login-open]").forEach((control) => {
    control.addEventListener("click", (event) => {
        event.preventDefault();
        openLoginDialog();
    });
});

if (loginForm) {
    setAuthMode("login");
    [loginEmailInput, loginPasswordInput].forEach((input) => {
        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter" && authMode === "login") {
                event.preventDefault();
                loginForm.requestSubmit();
            }
        });
    });
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearAuthError();
        const submittedMode = authMode;
        let endpoint;
        let payload;
        if (submittedMode === "registration-code") {
            endpoint = "/api/register/verify-code";
            payload = {
                email: loginEmailInput.value.trim(),
                challenge: pendingRegistrationChallenge,
                code: loginCodeInput.value.trim()
            };
        } else {
            endpoint = submittedMode === "register" ? "/api/register" : "/api/login";
            payload = {
                email: loginEmailInput.value.trim(),
                password: loginPasswordInput.value
            };
            if (submittedMode === "register") {
                payload.name = loginNameInput.value.trim();
            } else if (submittedMode === "login") {
                payload.remember = rememberMeInput.checked;
            }
        }
        authSubmit.disabled = true;
        authSubmit.classList.add("is-loading");
        authSubmit.setAttribute("aria-busy", "true");
        authSubmitLabel.textContent = submittedMode === "login"
            ? "Signing you in..."
            : submittedMode === "register"
                ? "Creating account..."
                : "Verifying...";
        const minimumLoginDelay = submittedMode === "login"
            ? new Promise((resolve) => window.setTimeout(resolve, 3000))
            : Promise.resolve();
        try {
            const result = await authRequest(endpoint, payload);
            if (submittedMode === "login") {
                await minimumLoginDelay;
            }
            if (submittedMode === "registration-code") {
                displayUser(result.user);
                showAuthSuccess(result.user, { kind: "verification" });
                return;
            }
            if (result.requiresVerification) {
                displayUser(null);
                setRegistrationVerificationMode(result.challenge, result.user.email);
                return;
            } else {
                displayUser(result.user);
            }
            if (submittedMode === "login") {
                loginSuccess.textContent = "Login successful! Welcome to NovaHive.";
                loginSuccess.hidden = false;
                await new Promise((resolve) => window.setTimeout(resolve, 900));
                window.location.assign("dashboard.html");
                return;
            }
            showAuthSuccess(result.user, {
                kind: submittedMode === "register" ? "register" : "login",
                requiresVerification: Boolean(result.requiresVerification)
            });
        } catch (error) {
            if (submittedMode === "login") {
                await minimumLoginDelay;
            }
            showAuthFailure(error, loginDialog);
        } finally {
            authSubmit.disabled = false;
            authSubmit.classList.remove("is-loading");
            authSubmit.removeAttribute("aria-busy");
            authSubmitLabel.textContent = authMode === "registration-code"
                ? "Verify email"
                : authMode === "register"
                    ? "Create Account"
                    : "Login";
        }
    });
}

if (firstNameForm) {
    firstNameForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const firstName = firstNameInput.value.trim();
        firstNameError.hidden = true;
        if (!firstName || firstName.length > 60 || !pendingFirstNameProfile) {
            firstNameError.textContent = "Enter a username between 1 and 60 characters.";
            firstNameError.hidden = false;
            return;
        }

        firstNameSubmit.disabled = true;
        try {
            const result = await authRequest("/api/username", { username: firstName });
            const profile = result.profile;
            displayUser(Object.assign({}, currentUser, { name: profile.name }));
            pendingFirstNameProfile = null;
            if (profileCompletionDialog) {
                closeAuthDialog(firstNameDialog, () => handlePostLoginProfile(profile));
            } else {
                closeAuthDialog(firstNameDialog, () => {
                    window.location.href = "dashboard.html";
                });
            }
        } catch (error) {
            firstNameError.textContent = error.message;
            firstNameError.hidden = false;
        } finally {
            firstNameSubmit.disabled = false;
        }
    });
}

if (profileCompletionDialog) {
    profileCompletionDialog.addEventListener("close", () => {
        if (pendingFirstNameProfile) {
            dismissProfileCompletion(pendingFirstNameProfile);
        } else if (currentProfile) {
            dismissProfileCompletion(currentProfile);
        }
    });

    profileCompletionDialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeAuthDialog(profileCompletionDialog);
    });

    if (profileCompletionLater) {
        profileCompletionLater.addEventListener("click", () => {
            closeAuthDialog(profileCompletionDialog);
        });
    }

    if (profileCompletionContinue) {
        profileCompletionContinue.addEventListener("click", () => {
            closeAuthDialog(profileCompletionDialog, () => {
                const settingsLink = document.querySelector('[data-dashboard-nav][data-view="settings"]');
                if (settingsLink) {
                    settingsLink.click();
                } else {
                    window.location.href = "dashboard.html#settings";
                }
            });
        });
    }
}

if (registrationCodeResend) {
    registrationCodeResend.addEventListener("click", async () => {
        registrationCodeResend.disabled = true;
        try {
            const result = await authRequest("/api/register/resend-code", {
                email: loginEmailInput.value.trim(),
                challenge: pendingRegistrationChallenge
            });
            pendingRegistrationChallenge = result.challenge;
            loginCodeHint.textContent = result.message;
            loginCodeInput.value = "";
            loginCodeInput.focus();
        } catch (error) {
            showAuthFailure(error, loginDialog);
        } finally {
            registrationCodeResend.disabled = false;
        }
    });
}

if (loginCodeBack) {
    loginCodeBack.addEventListener("click", () => {
        setAuthMode("login");
        loginEmailInput.focus();
    });
}

if (passwordResetOpen && passwordResetDialog) {
    passwordResetOpen.addEventListener("click", () => {
        setPasswordResetMode("request");
        resetEmailInput.value = loginEmailInput.value.trim();
        passwordResetDialog.showModal();
        resetEmailInput.focus();
    });
}

if (passwordResetForm) {
    passwordResetForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        passwordResetSubmit.disabled = true;
        passwordResetMessage.hidden = true;
        try {
            if (passwordResetMode === "request") {
                const result = await authRequest("/api/password-reset", {
                    email: resetEmailInput.value.trim()
                });
                showPasswordResetMessage(result.message, true);
                return;
            }
            if (resetNewPasswordInput.value !== resetConfirmPasswordInput.value) {
                showPasswordResetMessage("The passwords do not match. Please check them and try again.", false);
                resetConfirmPasswordInput.focus();
                return;
            }
            const result = await authRequest("/api/password-reset/complete", {
                token: pendingPasswordResetToken,
                password: resetNewPasswordInput.value
            });
            displayUser(null);
            passwordResetDialog.close();
            showAuthSuccess(result.user, { kind: "password-reset" });
        } catch (error) {
            showAuthFailure(error, passwordResetDialog);
        } finally {
            passwordResetSubmit.disabled = false;
        }
    });
}

if (passwordResetClose) {
    passwordResetClose.addEventListener("click", () => passwordResetDialog.close());
}

if (emailVerifySubmit) {
    emailVerifySubmit.addEventListener("click", async () => {
        emailVerifySubmit.disabled = true;
        emailVerifyError.hidden = true;
        try {
            const result = await authRequest("/api/verify", { token: pendingVerificationToken });
            displayUser(result.user);
            showAuthSuccess(result.user, { kind: "verification" });
        } catch (error) {
            showAuthFailure(error, emailVerifyDialog);
        } finally {
            emailVerifySubmit.disabled = false;
        }
    });
}

if (emailVerifyCancel) {
    emailVerifyCancel.addEventListener("click", () => emailVerifyDialog.close());
}

if (authModeToggle) {
    authModeToggle.addEventListener("click", () => {
        setAuthMode(authMode === "login" ? "register" : "login");
    });
}

if (passwordToggle) {
    passwordToggle.addEventListener("click", () => {
        const showPassword = loginPasswordInput.type === "password";
        loginPasswordInput.type = showPassword ? "text" : "password";
        passwordToggle.textContent = showPassword ? "Hide" : "Show";
        passwordToggle.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
        passwordToggle.setAttribute("aria-pressed", String(showPassword));
    });
}

if (authSuccessContinue) {
    authSuccessContinue.addEventListener("click", () => {
        if (authSuccessAction === "signin") {
            authSuccessDialog.close();
            setAuthMode("login");
            loginEmailInput.value = authSuccessEmail.textContent;
            loginPasswordInput.value = "";
            loginDialog.showModal();
            loginEmailInput.focus();
            return;
        }
        window.location.href = "dashboard.html";
    });
}

const loginCancel = document.querySelector("[data-login-cancel]");

if (loginCancel && loginDialog) {
    loginCancel.addEventListener("click", () => loginDialog.close());
}

document.querySelectorAll("[data-logout]").forEach((logoutLink) => {
    logoutLink.addEventListener("click", (event) => {
        event.preventDefault();
        signOut(true);
    });
});

const authQuery = new URLSearchParams(window.location.search);
const verificationToken = authQuery.get("verify");
const resetToken = authQuery.get("reset");
const googleStatus = authQuery.get("google");
const googleErrorReason = authQuery.get("reason");
if (authQuery.has("auth") && loginDialog) {
    openLoginDialog();
}
const googleErrorMessages = {
    "not-configured": "Google sign-in has not been configured yet. Please use email and password or contact the site administrator.",
    "rate-limited": "Too many Google sign-in attempts. Please wait a few minutes and try again.",
    "invalid-state": "This Google sign-in request could not be verified. Please try again.",
    "expired-state": "This Google sign-in request expired. Please try again.",
    cancelled: "Google sign-in was cancelled.",
    "invalid-response": "Google returned an incomplete sign-in response. Please try again.",
    "exchange-failed": "Nova Hive could not complete Google sign-in. Please try again.",
    "unverified-email": "Google must confirm your email address before it can be used to sign in.",
    "account-link-conflict": "This email is already linked to a different Google account. Sign in with the linked account or use email and password."
};
if (verificationToken && emailVerifyDialog) {
    pendingVerificationToken = verificationToken;
    emailVerifyDialog.showModal();
    removeAuthTokenFromAddress();
} else if (resetToken && passwordResetDialog) {
    setPasswordResetMode("complete", resetToken);
    passwordResetDialog.showModal();
    resetNewPasswordInput.focus();
    removeAuthTokenFromAddress();
}

authRequest("/api/me")
    .then((result) => {
        displayUser(result.user);
        loadPreferences(result.user);
        loadProfile();
        if (googleStatus === "error" && loginDialog) {
            loginDialog.showModal();
            showAuthNotice(
                "Google sign-in unavailable",
                googleErrorMessages[googleErrorReason] || "Google sign-in could not be completed. Please try again.",
                loginDialog
            );
            removeAuthTokenFromAddress();
        }
        if (!result.user && authQuery.has("auth") && loginDialog) {
            loginEmailInput.focus();
        } else if (result.user && authQuery.has("auth") && loginDialog) {
            loginDialog.close();
            window.location.assign("dashboard.html");
        }
    })
    .catch(() => {
        displayUser(null);
        loadProfile();
        if (loginDialog && authQuery.has("auth")) {
            loginEmailInput.focus();
        }
    });

window.addEventListener("online", () => {
    authRequest("/api/me")
        .then((result) => {
            displayUser(result.user);
            loadPreferences(result.user);
            loadProfile();
        })
        .catch(() => {
            displayUser(null);
        });
});

const themeToggle = document.querySelector("[data-theme-toggle]");

if (themeToggle) {
    const moonIcon = themeToggle.querySelector("[data-theme-moon]");
    const sunIcon = themeToggle.querySelector("[data-theme-sun]");
    const savedTheme = localStorage.getItem("novaHiveTheme");

    function applyTheme(theme) {
        const isDark = theme === "dark";
        document.body.dataset.theme = isDark ? "dark" : "light";
        themeToggle.setAttribute("aria-pressed", String(isDark));
        themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
        themeToggle.title = isDark ? "Switch to light mode" : "Switch to dark mode";
        moonIcon.hidden = isDark;
        sunIcon.hidden = !isDark;
    }

    applyTheme(savedTheme === "dark" ? "dark" : "light");

    themeToggle.addEventListener("click", () => {
        const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
        localStorage.setItem("novaHiveTheme", nextTheme);
        applyTheme(nextTheme);
    });
}

const dashboardShell = document.querySelector(".dashboard-shell");
const sidebarToggle = document.querySelector("[data-sidebar-toggle]");
const dashboardSidebar = document.querySelector("#dashboard-sidebar");
const dashboardSidebarHeader = document.querySelector(".dashboard-sidebar-header");
const dashboardTopbar = document.querySelector(".dashboard-topbar");
const dashboardTopbarBrand = document.querySelector(".dashboard-topbar-brand");
const dashboardSidebarBackdrop = document.querySelector("[data-sidebar-backdrop]");
const dashboardMobileNavigation = window.matchMedia("(max-width: 680px)");
const dashboardSidebarLogo = dashboardSidebar && dashboardSidebar.querySelector(".dashboard-logo");
const dashboardTopbarLogo = document.querySelector(".dashboard-topbar-logo");

function animateDashboardLogo(logo) {
    if (!logo) {
        return;
    }
    logo.classList.remove("is-animating");
    void logo.offsetWidth;
    logo.classList.add("is-animating");
}

function setDashboardSidebarCollapsed(isCollapsed) {
    if (!dashboardShell || !sidebarToggle || !dashboardSidebar) {
        return;
    }
    dashboardShell.classList.toggle("is-sidebar-collapsed", isCollapsed);
    sidebarToggle.setAttribute("aria-expanded", String(!isCollapsed));
    sidebarToggle.setAttribute(
        "aria-label",
        isCollapsed ? "Show navigation sidebar" : "Hide navigation sidebar"
    );
    sidebarToggle.title = isCollapsed ? "Show navigation sidebar" : "Hide navigation sidebar";
    dashboardSidebar.setAttribute("aria-hidden", String(isCollapsed));
    dashboardSidebar.inert = isCollapsed;
    document.body.classList.toggle(
        "dashboard-sidebar-open",
        !isCollapsed && dashboardMobileNavigation.matches
    );
    if (dashboardSidebarBackdrop) {
        dashboardSidebarBackdrop.hidden = isCollapsed || !dashboardMobileNavigation.matches;
    }
    animateDashboardLogo(
        dashboardMobileNavigation.matches
            ? (isCollapsed ? dashboardTopbarLogo : dashboardSidebarLogo)
            : (isCollapsed ? null : dashboardSidebarLogo)
    );
    if (
        isCollapsed
        && dashboardMobileNavigation.matches
        && (dashboardSidebar.contains(document.activeElement) || document.activeElement === dashboardSidebarBackdrop)
    ) {
        sidebarToggle.focus();
    }
}

if (
    dashboardShell
    && sidebarToggle
    && dashboardSidebar
    && dashboardSidebarHeader
    && dashboardTopbar
    && dashboardTopbarBrand
) {
    function placeSidebarToggle() {
        if (dashboardMobileNavigation.matches || dashboardShell.classList.contains("is-sidebar-collapsed")) {
            dashboardTopbarBrand.insertBefore(sidebarToggle, dashboardTopbarBrand.firstElementChild);
        } else {
            dashboardSidebarHeader.appendChild(sidebarToggle);
        }
    }

    setDashboardSidebarCollapsed(
        dashboardMobileNavigation.matches || dashboardShell.classList.contains("is-sidebar-collapsed")
    );
    placeSidebarToggle();

    sidebarToggle.addEventListener("click", () => {
        const isCollapsed = !dashboardShell.classList.contains("is-sidebar-collapsed");
        setDashboardSidebarCollapsed(isCollapsed);
        placeSidebarToggle();
    });

    if (dashboardSidebarBackdrop) {
        dashboardSidebarBackdrop.addEventListener("click", () => {
            setDashboardSidebarCollapsed(true);
        });
    }

    dashboardMobileNavigation.addEventListener("change", (event) => {
        setDashboardSidebarCollapsed(event.matches);
        placeSidebarToggle();
    });

    document.addEventListener("keydown", (event) => {
        if (
            event.key === "Escape"
            && dashboardMobileNavigation.matches
            && !dashboardShell.classList.contains("is-sidebar-collapsed")
        ) {
            setDashboardSidebarCollapsed(true);
        }
    });
}

document.querySelectorAll("[data-dashboard-nav]").forEach((navLink) => {
    navLink.addEventListener("click", (event) => {
        event.preventDefault();
        document.querySelectorAll("[data-dashboard-nav]").forEach((link) => {
            link.classList.remove("active");
            link.removeAttribute("aria-current");
        });

        navLink.classList.add("active");
        navLink.setAttribute("aria-current", "page");
        showDashboardPage(navLink.dataset.view || "shopping-dashboard");
        window.history.replaceState(null, "", window.location.pathname + "#" + (navLink.dataset.view || "shopping-dashboard"));
        if (dashboardMobileNavigation.matches) {
            setDashboardSidebarCollapsed(true);
        }
    });
});

document.querySelectorAll("[data-open-dashboard]").forEach((button) => {
    button.addEventListener("click", () => {
        const pageId = button.dataset.openDashboard;
        showDashboardPage(pageId);
        const navLink = Array.from(document.querySelectorAll("[data-dashboard-nav]"))
            .find((link) => link.dataset.view === pageId);
        if (navLink) {
            navLink.click();
        }
    });
});

const notificationToggle = document.querySelector("[data-notification-toggle]");
const notificationPanel = document.querySelector("[data-notification-panel]");
const notificationIndicator = document.querySelector("[data-notification-indicator]");

function positionPanelToggle(panel, toggle) {
    const toggleRect = toggle.getBoundingClientRect();
    const panelLeft = panel.offsetLeft;
    const panelTop = panel.offsetTop;
    const left = toggleRect.left - panelLeft - panel.clientLeft;
    const top = toggleRect.top - panelTop - panel.clientTop;

    if (toggle.parentElement !== panel) {
        panel.appendChild(toggle);
    }
    toggle.classList.add("panel-dialog-toggle");
    toggle.style.setProperty("--panel-toggle-left", left + "px");
    toggle.style.setProperty("--panel-toggle-top", top + "px");
}

function restorePanelToggle(toggle, wrap) {
    toggle.classList.remove("panel-dialog-toggle");
    toggle.style.removeProperty("--panel-toggle-left");
    toggle.style.removeProperty("--panel-toggle-top");
    wrap.appendChild(toggle);
}

if (notificationToggle && notificationPanel) {
    const notificationWrap = notificationToggle.closest(".notification-wrap");

    notificationToggle.addEventListener("click", () => {
        if (notificationPanel.open) {
            notificationPanel.close();
            return;
        }

        const cartPanel = document.querySelector("[data-cart-panel]");
        const cartToggle = document.querySelector("[data-cart-toggle]");
        if (cartPanel && cartPanel.open) {
            cartPanel.close();
        }
        if (cartToggle) {
            cartToggle.setAttribute("aria-expanded", "false");
        }

        positionNotificationPanel();
        notificationPanel.showModal();
        positionNotificationPanel();
        positionPanelToggle(notificationPanel, notificationToggle);
        notificationToggle.setAttribute("aria-expanded", "true");
        if (notificationIndicator) {
            notificationIndicator.hidden = true;
        }
    });

    notificationPanel.addEventListener("close", () => {
        notificationToggle.setAttribute("aria-expanded", "false");
        if (notificationWrap) {
            restorePanelToggle(notificationToggle, notificationWrap);
        }
        notificationToggle.focus();
    });

    notificationPanel.addEventListener("click", (event) => {
        if (event.target === notificationPanel) {
            notificationPanel.close();
        }
    });

    notificationPanel.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            event.preventDefault();
            notificationPanel.close();
        }
    });

    document.addEventListener("click", (event) => {
        if (
            notificationPanel.open &&
            !event.target.closest(".notification-wrap, [data-notification-panel]")
        ) {
            notificationPanel.close();
        }
    });

    function positionNotificationPanel() {
        const toggleRect = notificationToggle.getBoundingClientRect();
        const viewportWidth = document.documentElement.clientWidth;
        const panelWidth = Math.min(300, Math.max(0, viewportWidth - 32));
        const desiredRight = viewportWidth - toggleRect.right;
        const maximumRight = Math.max(16, viewportWidth - panelWidth - 16);
        const panelRight = Math.max(16, Math.min(desiredRight, maximumRight));
        const panelTop = toggleRect.bottom + 12;
        const opensAbove = window.innerHeight - panelTop < 120;
        const caretRight = Math.max(
            16,
            Math.min(desiredRight - panelRight + toggleRect.width / 2, panelWidth - 16)
        );
        const panelTopPosition = opensAbove ? Math.max(12, toggleRect.top - 120) : panelTop;
        notificationPanel.classList.toggle("opens-above", opensAbove);
        notificationPanel.style.setProperty("--notification-panel-top", panelTopPosition + "px");
        notificationPanel.style.setProperty("--notification-panel-right", panelRight + "px");
        notificationPanel.style.setProperty("--notification-caret-right", caretRight + "px");
    }

    window.addEventListener("resize", () => {
        if (notificationPanel.open) {
            positionNotificationPanel();
            positionPanelToggle(notificationPanel, notificationToggle);
        }
    });
}

const productGrid = document.querySelector("[data-product-grid]");

const localeMessages = {
    fr: {
        "Welcome": "Bienvenue",
        "Dashboard": "Tableau de bord", "My Orders": "Mes commandes", "Addresses": "Adresses",
        "Profile": "Profil", "Favourites": "Favoris", "Wishlist": "Liste de souhaits",
        "Reviews": "Avis", "Recently Viewed": "Récemment consultés", "Security": "Sécurité",
        "Settings": "Paramètres", "Language & Region": "Langue et région",
        "Personalise your experience": "Personnalisez votre expérience",
        "Choose how Nova Hive displays language, location, prices and local time.": "Choisissez la langue, la région, la devise et l'heure locale de Nova Hive.",
        "Language": "Langue", "Country or region": "Pays ou région", "Currency": "Devise",
        "Time zone": "Fuseau horaire", "Search countries...": "Rechercher un pays...",
        "Foreign-currency prices use exchange rates provided by open.er-api.com. Original NGN product prices never change.": "Les prix en devise étrangère utilisent les taux de change fournis par open.er-api.com. Les prix d'origine en NGN restent inchangés.",
        "Save changes": "Enregistrer", "Cancel": "Annuler",
        "Welcome to Nova Hive": "Bienvenue chez Nova Hive", "All products": "Tous les produits",
        "Clothes": "Vêtements", "Shoes": "Chaussures", "Bags": "Sacs", "Accessories": "Accessoires",
        "clothes": "vêtements", "shoes": "chaussures", "bags": "sacs", "accessories": "accessoires",
        "Search products": "Rechercher des produits", "Your cart": "Votre panier", "Cart": "Panier",
        "Total": "Total", "Your cart is empty.": "Votre panier est vide.",
        "item": "article", "items": "articles", "each": "l'unité",
        "Shop": "Boutique", "New Arrivals": "Nouveautés", "About": "À propos",
        "Contact": "Contact", "Shop Now": "Acheter", "Featured Collections": "Collections à la une",
        "More to Explore": "À découvrir", "Thoughtful finds for your everyday.": "Des trouvailles choisies pour votre quotidien.",
        "Username": "Nom d'utilisateur", "Surname": "Nom de famille", "Phone number": "Téléphone",
        "Address": "Adresse", "Gender": "Genre", "Profile photo": "Photo de profil",
        "Save profile": "Enregistrer le profil", "Orders": "Commandes",
        "Exchange rates last updated:": "Dernière mise à jour des taux de change :",
        "A considered collection": "Une collection choisie",
        "Discover the latest trends and exclusive finds.": "Découvrez les dernières tendances et des pièces exclusives.",
        "Free Shipping": "Livraison gratuite", "Special Offers": "Offres spéciales",
        "Secure Checkout": "Paiement sécurisé", "Best Sellers": "Meilleures ventes",
        "Summer Essentials": "Essentiels d'été", "Travel Organizers": "Accessoires de voyage",
        "Occasion Edit": "Sélection pour les occasions", "Gift Picks": "Idées cadeaux",
        "Thank you for choosing us. Explore our collection and find something you love.": "Merci de nous avoir choisis. Découvrez notre collection et trouvez votre coup de cœur.",
        "Continue to pay": "Continuer vers le paiement", "Add to cart": "Ajouter au panier",
        "Already in cart": "Déjà dans le panier", "No products match your search.": "Aucun produit ne correspond à votre recherche.",
        "No orders yet": "Aucune commande", "Continue shopping": "Continuer les achats",
        "Sign in": "Se connecter", "Sign out": "Se déconnecter", "Notifications": "Notifications"
    },
    es: {
        "Welcome": "Bienvenido",
        "Dashboard": "Panel", "My Orders": "Mis pedidos", "Addresses": "Direcciones",
        "Profile": "Perfil", "Favourites": "Favoritos", "Wishlist": "Lista de deseos",
        "Reviews": "Reseñas", "Recently Viewed": "Vistos recientemente", "Security": "Seguridad",
        "Settings": "Configuración", "Language & Region": "Idioma y región",
        "Personalise your experience": "Personaliza tu experiencia",
        "Choose how Nova Hive displays language, location, prices and local time.": "Elige el idioma, la ubicación, la moneda y la hora local de Nova Hive.",
        "Language": "Idioma", "Country or region": "País o región", "Currency": "Moneda",
        "Time zone": "Zona horaria", "Search countries...": "Buscar países...",
        "Foreign-currency prices use exchange rates provided by open.er-api.com. Original NGN product prices never change.": "Los precios en moneda extranjera usan los tipos de cambio de open.er-api.com. Los precios originales en NGN no cambian.",
        "Save changes": "Guardar cambios", "Cancel": "Cancelar",
        "Welcome to Nova Hive": "Te damos la bienvenida a Nova Hive", "All products": "Todos los productos",
        "Clothes": "Ropa", "Shoes": "Zapatos", "Bags": "Bolsos", "Accessories": "Accesorios",
        "clothes": "ropa", "shoes": "zapatos", "bags": "bolsos", "accessories": "accesorios",
        "Search products": "Buscar productos", "Your cart": "Tu carrito", "Cart": "Carrito",
        "Total": "Total", "Your cart is empty.": "Tu carrito está vacío.",
        "item": "artículo", "items": "artículos", "each": "cada uno",
        "Shop": "Tienda", "New Arrivals": "Novedades", "About": "Acerca de",
        "Contact": "Contacto", "Shop Now": "Comprar", "Featured Collections": "Colecciones destacadas",
        "More to Explore": "Más por descubrir", "Thoughtful finds for your everyday.": "Hallazgos especiales para cada día.",
        "Username": "Nombre de usuario", "Surname": "Apellido", "Phone number": "Teléfono",
        "Address": "Dirección", "Gender": "Género", "Profile photo": "Foto de perfil",
        "Save profile": "Guardar perfil", "Orders": "Pedidos",
        "Exchange rates last updated:": "Última actualización de los tipos de cambio:",
        "A considered collection": "Una colección selecta",
        "Discover the latest trends and exclusive finds.": "Descubre las últimas tendencias y productos exclusivos.",
        "Free Shipping": "Envío gratis", "Special Offers": "Ofertas especiales",
        "Secure Checkout": "Pago seguro", "Best Sellers": "Más vendidos",
        "Summer Essentials": "Esenciales de verano", "Travel Organizers": "Organizadores de viaje",
        "Occasion Edit": "Selección para ocasiones", "Gift Picks": "Ideas de regalo",
        "Thank you for choosing us. Explore our collection and find something you love.": "Gracias por elegirnos. Explora nuestra colección y encuentra algo que te encante.",
        "Continue to pay": "Continuar al pago", "Add to cart": "Añadir al carrito",
        "Already in cart": "Ya está en el carrito", "No products match your search.": "Ningún producto coincide con tu búsqueda.",
        "No orders yet": "Aún no hay pedidos", "Continue shopping": "Seguir comprando",
        "Sign in": "Iniciar sesión", "Sign out": "Cerrar sesión", "Notifications": "Notificaciones"
    },
    pt: {
        "Welcome": "Boas-vindas",
        "Dashboard": "Painel", "My Orders": "Meus pedidos", "Addresses": "Endereços",
        "Profile": "Perfil", "Favourites": "Favoritos", "Wishlist": "Lista de desejos",
        "Reviews": "Avaliações", "Recently Viewed": "Vistos recentemente", "Security": "Segurança",
        "Settings": "Configurações", "Language & Region": "Idioma e região",
        "Personalise your experience": "Personalize sua experiência",
        "Choose how Nova Hive displays language, location, prices and local time.": "Escolha o idioma, a localização, a moeda e a hora local da Nova Hive.",
        "Language": "Idioma", "Country or region": "País ou região", "Currency": "Moeda",
        "Time zone": "Fuso horário", "Search countries...": "Pesquisar países...",
        "Foreign-currency prices use exchange rates provided by open.er-api.com. Original NGN product prices never change.": "Os preços em moeda estrangeira usam as taxas de câmbio de open.er-api.com. Os preços originais em NGN não são alterados.",
        "Save changes": "Salvar alterações", "Cancel": "Cancelar",
        "Welcome to Nova Hive": "Boas-vindas à Nova Hive", "All products": "Todos os produtos",
        "Clothes": "Roupas", "Shoes": "Calçados", "Bags": "Bolsas", "Accessories": "Acessórios",
        "clothes": "roupas", "shoes": "calçados", "bags": "bolsas", "accessories": "acessórios",
        "Search products": "Pesquisar produtos", "Your cart": "Seu carrinho", "Cart": "Carrinho",
        "Total": "Total", "Your cart is empty.": "Seu carrinho está vazio.",
        "item": "item", "items": "itens", "each": "cada",
        "Shop": "Loja", "New Arrivals": "Novidades", "About": "Sobre",
        "Contact": "Contato", "Shop Now": "Comprar", "Featured Collections": "Coleções em destaque",
        "More to Explore": "Mais para descobrir", "Thoughtful finds for your everyday.": "Achados especiais para o seu dia a dia.",
        "Username": "Nome de usuário", "Surname": "Sobrenome", "Phone number": "Telefone",
        "Address": "Endereço", "Gender": "Gênero", "Profile photo": "Foto do perfil",
        "Save profile": "Salvar perfil", "Orders": "Pedidos",
        "Exchange rates last updated:": "Última atualização das taxas de câmbio:",
        "A considered collection": "Uma coleção selecionada",
        "Discover the latest trends and exclusive finds.": "Descubra as últimas tendências e produtos exclusivos.",
        "Free Shipping": "Frete grátis", "Special Offers": "Ofertas especiais",
        "Secure Checkout": "Pagamento seguro", "Best Sellers": "Mais vendidos",
        "Summer Essentials": "Essenciais de verão", "Travel Organizers": "Organizadores de viagem",
        "Occasion Edit": "Seleção para ocasiões", "Gift Picks": "Sugestões de presentes",
        "Thank you for choosing us. Explore our collection and find something you love.": "Agradecemos por nos escolher. Explore nossa coleção e encontre algo especial.",
        "Continue to pay": "Continuar para o pagamento", "Add to cart": "Adicionar ao carrinho",
        "Already in cart": "Já está no carrinho", "No products match your search.": "Nenhum produto corresponde à sua pesquisa.",
        "No orders yet": "Ainda não há pedidos", "Continue shopping": "Continuar comprando",
        "Sign in": "Entrar", "Sign out": "Sair", "Notifications": "Notificações"
    },
};

const localeCountryCodes = (
    "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
    "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO " +
    "FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE " +
    "JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO " +
    "MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW " +
    "PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM " +
    "TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW"
).split(" ");
const preferenceStorageKey = "novaHivePreferences";
const preferenceLanguageInput = document.querySelector("[data-preference-language]");
const preferenceCountryInput = document.querySelector("[data-preference-country]");
const preferenceCountryOptions = document.querySelector("#locale-country-options");
const preferenceCurrencyInput = document.querySelector("[data-preference-currency]");
const preferenceTimeZoneInput = document.querySelector("[data-preference-time-zone]");
const preferencesForm = document.querySelector("[data-preferences-form]");
const preferencesFeedback = document.querySelector("[data-preferences-feedback]");
const exchangeRateUpdatedNote = document.querySelector("[data-exchange-rate-updated]");
const countryNameByCode = new Map();
const countryCodeByName = new Map();
const textNodeOriginals = new WeakMap();
const attributeOriginals = new WeakMap();
let exchangeRates = null;
let exchangeRatesFetchedAt = 0;

function translateUi(text) {
    const language = preferences ? preferences.language : "en";
    return (localeMessages[language] && localeMessages[language][text]) || text;
}

function translatePage() {
    const messages = localeMessages[preferences.language] || {};
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let textNode = walker.nextNode();
    while (textNode) {
        if (!textNodeOriginals.has(textNode)) {
            textNodeOriginals.set(textNode, textNode.nodeValue);
        }
        const original = textNodeOriginals.get(textNode);
        const trimmed = original.trim();
        if (trimmed && messages[trimmed]) {
            textNode.nodeValue = original.replace(trimmed, messages[trimmed]);
        } else if (textNode.nodeValue !== original) {
            textNode.nodeValue = original;
        }
        textNode = walker.nextNode();
    }
    document.querySelectorAll("[placeholder], [aria-label], [title]").forEach((element) => {
        ["placeholder", "aria-label", "title"].forEach((attribute) => {
            if (!element.hasAttribute(attribute)) {
                return;
            }
            let originals = attributeOriginals.get(element);
            if (!originals) {
                originals = {};
                attributeOriginals.set(element, originals);
            }
            if (!(attribute in originals)) {
                originals[attribute] = element.getAttribute(attribute);
            }
            const original = originals[attribute];
            element.setAttribute(attribute, messages[original] || original);
        });
    });
    document.documentElement.lang = preferences.language;
    document.documentElement.dir = "ltr";
}

function detectCountry() {
    const locale = navigator.language || "";
    const region = locale.match(/[-_]([A-Za-z]{2})$/);
    const country = region ? region[1].toUpperCase() : "NG";
    return localeCountryCodes.includes(country) ? country : "NG";
}

function detectTimeZone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Lagos";
    } catch (error) {
        return "Africa/Lagos";
    }
}

function readSavedPreferences() {
    const defaults = {
        language: "en",
        country: detectCountry(),
        currency: "NGN",
        time_zone: detectTimeZone()
    };
    try {
        const saved = JSON.parse(localStorage.getItem(preferenceStorageKey) || "null");
        if (!saved || typeof saved !== "object") {
            return defaults;
        }
        return {
            language: ["en", "fr", "es", "pt"].includes(saved.language) ? saved.language : defaults.language,
            country: localeCountryCodes.includes(saved.country) ? saved.country : defaults.country,
            currency: ["NGN", "USD", "GBP", "EUR"].includes(saved.currency) ? saved.currency : defaults.currency,
            time_zone: typeof saved.time_zone === "string" && saved.time_zone
                ? saved.time_zone
                : defaults.time_zone
        };
    } catch (error) {
        return defaults;
    }
}

let preferences = readSavedPreferences();
let savedPreferences = Object.assign({}, preferences);

function setPreferencesFeedback(message, isError) {
    if (!preferencesFeedback) {
        return;
    }
    preferencesFeedback.textContent = message;
    preferencesFeedback.classList.toggle("is-error", Boolean(isError));
}

function buildCountryOptions() {
    if (!preferenceCountryOptions) {
        return;
    }
    const names = new Intl.DisplayNames([preferences.language], { type: "region" });
    const collator = new Intl.Collator(preferences.language);
    const countries = localeCountryCodes.map((code) => [code, names.of(code) || code]);
    countries.sort((left, right) => collator.compare(left[1], right[1]));
    countryNameByCode.clear();
    countryCodeByName.clear();
    preferenceCountryOptions.replaceChildren();
    countries.forEach(([code, name]) => {
        countryNameByCode.set(code, name);
        countryCodeByName.set(name.toLocaleLowerCase(preferences.language), code);
        const option = document.createElement("option");
        option.value = name;
        preferenceCountryOptions.append(option);
    });
}

function buildTimeZoneOptions() {
    if (!preferenceTimeZoneInput) {
        return;
    }
    const zones = typeof Intl.supportedValuesOf === "function"
        ? Intl.supportedValuesOf("timeZone")
        : ["Africa/Lagos", "America/New_York", "Asia/Dubai", "Asia/Kolkata", "Europe/London", "Europe/Paris", "UTC"];
    if (!zones.includes("Africa/Lagos")) {
        zones.push("Africa/Lagos");
    }
    if (!zones.includes("UTC")) {
        zones.push("UTC");
    }
    if (preferences.time_zone && !zones.includes(preferences.time_zone)) {
        zones.push(preferences.time_zone);
    }
    zones.sort();
    preferenceTimeZoneInput.replaceChildren();
    zones.forEach((zone) => {
        const option = document.createElement("option");
        option.value = zone;
        option.textContent = zone === "Africa/Lagos" ? "Africa/Lagos (WAT)" : zone;
        preferenceTimeZoneInput.append(option);
    });
}

function displayPreferenceValues() {
    if (preferenceLanguageInput) {
        preferenceLanguageInput.value = preferences.language;
    }
    if (preferenceCurrencyInput) {
        preferenceCurrencyInput.value = preferences.currency;
    }
    if (preferenceTimeZoneInput) {
        preferenceTimeZoneInput.value = preferences.time_zone;
    }
    if (preferenceCountryInput) {
        preferenceCountryInput.value = countryNameByCode.get(preferences.country) || "Nigeria";
    }
}

function formatPrice(amount) {
    const requestedCurrency = preferences.currency;
    const hasRate = requestedCurrency === "NGN"
        || Boolean(exchangeRates && exchangeRates.rates[requestedCurrency]);
    const currency = hasRate ? requestedCurrency : "NGN";
    const convertedAmount = currency === "NGN" ? amount : amount * exchangeRates.rates[currency];
    const locale = preferences.language + "-" + preferences.country;
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
        minimumFractionDigits: currency === "NGN" ? 0 : 2,
        maximumFractionDigits: currency === "NGN" ? 0 : 2
    }).format(convertedAmount);
}

function notifyLocaleChange() {
    document.dispatchEvent(new Event("nova-hive-locale-change"));
}

function applyPreferences(nextPreferences, persist) {
    preferences = {
        language: nextPreferences.language || "en",
        country: nextPreferences.country || detectCountry(),
        currency: nextPreferences.currency || "NGN",
        time_zone: nextPreferences.time_zone || detectTimeZone()
    };
    buildCountryOptions();
    buildTimeZoneOptions();
    displayPreferenceValues();
    translatePage();
    displayUser(currentUser);
    if (persist) {
        localStorage.setItem(preferenceStorageKey, JSON.stringify(preferences));
        savedPreferences = Object.assign({}, preferences);
    }
    notifyLocaleChange();
}

async function loadExchangeRates() {
    if (exchangeRates && Date.now() - exchangeRatesFetchedAt < 6 * 60 * 60 * 1000) {
        return exchangeRates;
    }
    try {
        const cached = JSON.parse(localStorage.getItem("novaHiveExchangeRates") || "null");
        if (
            cached
            && cached.rates
            && Date.now() - cached.fetchedAt < 7 * 24 * 60 * 60 * 1000
            && ["USD", "GBP", "EUR"].every((currency) => Number(cached.rates[currency]) > 0)
        ) {
            exchangeRates = cached;
            exchangeRatesFetchedAt = cached.fetchedAt;
        }
    } catch (error) {
        localStorage.removeItem("novaHiveExchangeRates");
    }
    if (exchangeRates && Date.now() - exchangeRatesFetchedAt < 6 * 60 * 60 * 1000) {
        if (exchangeRateUpdatedNote && exchangeRates.updated) {
            exchangeRateUpdatedNote.textContent =
                translateUi("Exchange rates last updated:") + " " + exchangeRates.updated;
            exchangeRateUpdatedNote.hidden = false;
        }
        return exchangeRates;
    }
    try {
        const response = await fetch("/api/exchange-rates", { credentials: "same-origin" });
        const result = await response.json();
        if (
            !response.ok
            || !result.rates
            || !["USD", "GBP", "EUR"].every((currency) => Number(result.rates[currency]) > 0)
        ) {
            throw new Error(result.error || "Current exchange rates are unavailable.");
        }
        exchangeRates = {
            rates: result.rates,
            updated: result.updated,
            fetchedAt: Date.now()
        };
        exchangeRatesFetchedAt = exchangeRates.fetchedAt;
        localStorage.setItem("novaHiveExchangeRates", JSON.stringify(exchangeRates));
    } catch (error) {
        if (!exchangeRates || Date.now() - exchangeRatesFetchedAt >= 7 * 24 * 60 * 60 * 1000) {
            throw error instanceof TypeError
                ? new Error("Current exchange rates are unavailable.")
                : error;
        }
    }
    if (exchangeRateUpdatedNote && exchangeRates.updated) {
        exchangeRateUpdatedNote.textContent =
            translateUi("Exchange rates last updated:") + " " + exchangeRates.updated;
        exchangeRateUpdatedNote.hidden = false;
    }
    return exchangeRates;
}

async function loadPreferences(user) {
    if (!user) {
        return;
    }
    try {
        const response = await fetch("/api/preferences", { credentials: "same-origin" });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "Could not load your preferences.");
        }
        applyPreferences(result.preferences, true);
        if (preferences.currency !== "NGN") {
            try {
                await loadExchangeRates();
                notifyLocaleChange();
            } catch (error) {
                setPreferencesFeedback("Exchange rates are unavailable; prices are shown in NGN for now.", true);
            }
        }
    } catch (error) {
        setPreferencesFeedback(error.message, true);
    }
}

if (preferenceTimeZoneInput) {
    buildTimeZoneOptions();
}
buildCountryOptions();
displayPreferenceValues();
translatePage();
displayUser(null);
if (preferences.currency !== "NGN") {
    loadExchangeRates()
        .then(notifyLocaleChange)
        .catch(() => setPreferencesFeedback("Exchange rates are unavailable; prices are shown in NGN for now.", true));
}

if (preferencesForm) {
    preferenceLanguageInput.addEventListener("change", () => {
        const countryCode = countryCodeByName.get(
            preferenceCountryInput.value.trim().toLocaleLowerCase(preferences.language)
        );
        applyPreferences({
            ...preferences,
            language: preferenceLanguageInput.value,
            country: countryCode || preferences.country
        });
    });
    preferenceCountryInput.addEventListener("change", () => {
        const countryCode = countryCodeByName.get(
            preferenceCountryInput.value.trim().toLocaleLowerCase(preferences.language)
        );
        if (countryCode) {
            applyPreferences({ ...preferences, country: countryCode });
        }
    });
    preferenceCurrencyInput.addEventListener("change", async () => {
        const currency = preferenceCurrencyInput.value;
        try {
            if (currency !== "NGN") {
                await loadExchangeRates();
            }
            applyPreferences({ ...preferences, currency });
            setPreferencesFeedback("", false);
        } catch (error) {
            preferenceCurrencyInput.value = preferences.currency;
            setPreferencesFeedback(error.message, true);
        }
    });
    preferenceTimeZoneInput.addEventListener("change", () => {
        applyPreferences({ ...preferences, time_zone: preferenceTimeZoneInput.value });
    });
    document.querySelector("[data-preferences-cancel]").addEventListener("click", () => {
        applyPreferences(savedPreferences);
        setPreferencesFeedback("Your unsaved changes were cancelled.", false);
    });
    preferencesForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const country = countryCodeByName.get(
            preferenceCountryInput.value.trim().toLocaleLowerCase(preferences.language)
        );
        if (!country) {
            setPreferencesFeedback("Choose a country from the suggested list.", true);
            preferenceCountryInput.focus();
            return;
        }
        const proposed = {
            language: preferenceLanguageInput.value,
            country,
            currency: preferenceCurrencyInput.value,
            time_zone: preferenceTimeZoneInput.value
        };
        const saveButton = preferencesForm.querySelector("[data-preferences-save]");
        saveButton.disabled = true;
        try {
            if (proposed.currency !== "NGN") {
                await loadExchangeRates();
            }
            if (currentUser) {
                const response = await fetch("/api/preferences", {
                    method: "PUT",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        language: proposed.language,
                        country: proposed.country,
                        currency: proposed.currency,
                        time_zone: proposed.time_zone
                    })
                });
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.error || "Could not save your preferences.");
                }
                applyPreferences(result.preferences, true);
            } else {
                applyPreferences(proposed, true);
            }
            setPreferencesFeedback("Your language and region preferences have been saved.", false);
        } catch (error) {
            setPreferencesFeedback(error.message, true);
        } finally {
            saveButton.disabled = false;
        }
    });
}

if (productGrid) {
    const searchInput = document.querySelector("[data-product-search]");
    const categoryButtons = document.querySelectorAll("[data-category-filter]");
    const categoryIndicator = document.querySelector("[data-category-indicator]");
    const categoryContainer = document.querySelector(".product-categories");
    const noProductsMessage = document.querySelector("[data-no-products]");
    const shoppingNotice = document.querySelector("[data-shopping-notice]");
    const favoriteCount = document.querySelector("[data-favorite-count]");
    const cartCount = document.querySelector("[data-cart-count]");
    const cartToggle = document.querySelector("[data-cart-toggle]");
    const cartPanel = document.querySelector("[data-cart-panel]");
    const cartClose = document.querySelector("[data-cart-close]");
    const cartList = document.querySelector("[data-cart-items]");
    const cartEmptyMessage = document.querySelector("[data-cart-empty]");
    const cartItemCount = document.querySelector("[data-cart-item-count]");
    const cartTotal = document.querySelector("[data-cart-total]");
    const checkoutButton = document.querySelector("[data-checkout]");
    const paymentMethod = document.querySelector("[data-payment-method]");
    const paymentPrompt = document.querySelector("[data-payment-prompt]");
    const paymentPromptTitle = document.querySelector("[data-payment-prompt-title]");
    const paymentPromptMessage = document.querySelector("[data-payment-prompt-message]");
    const paymentPromptClose = document.querySelector("[data-payment-prompt-close]");
    const paymentPromptAction = document.querySelector("[data-payment-prompt-action]");
    const addressDialog = document.querySelector("[data-address-dialog]");
    const addressForm = document.querySelector("[data-address-form]");
    const checkoutAddressInput = document.querySelector("[data-checkout-address]");
    const addressError = document.querySelector("[data-address-error]");
    const addressCancel = document.querySelector("[data-address-cancel]");
    const bankTransferDialog = document.querySelector("[data-bank-transfer-dialog]");
    const bankTransferTotal = document.querySelector("[data-bank-transfer-total]");
    const bankReceiptInput = document.querySelector("[data-bank-receipt]");
    const bankReceiptName = document.querySelector("[data-bank-receipt-name]");
    const bankTransferError = document.querySelector("[data-bank-transfer-error]");
    const bankTransferCancel = document.querySelector("[data-bank-transfer-cancel]");
    const bankTransferSubmit = document.querySelector("[data-bank-transfer-submit]");
    const cardPaymentDialog = document.querySelector("[data-card-payment-dialog]");
    const cardPaymentForm = document.querySelector("[data-card-payment-form]");
    const cardholderInput = document.querySelector("[data-cardholder]");
    const cardNumberInput = document.querySelector("[data-card-number]");
    const cardExpiryInput = document.querySelector("[data-card-expiry]");
    const cardCvcInput = document.querySelector("[data-card-cvc]");
    const cardPaymentError = document.querySelector("[data-card-payment-error]");
    const cardPaymentCancel = document.querySelector("[data-card-payment-cancel]");
    const cashDeliveryDialog = document.querySelector("[data-cash-delivery-dialog]");
    const cashDeliveryTotal = document.querySelector("[data-cash-delivery-total]");
    const cashDeliveryCancel = document.querySelector("[data-cash-delivery-cancel]");
    const cashDeliverySubmit = document.querySelector("[data-cash-delivery-submit]");
    const paymentProcessingDialog = document.querySelector("[data-payment-processing-dialog]");
    const paymentProcessingMessage = document.querySelector("[data-payment-processing-message]");
    const paymentProgressSteps = document.querySelectorAll("[data-payment-progress-step]");
    const paymentNotReceivedDialog = document.querySelector("[data-payment-not-received-dialog]");
    const paymentNotReceivedClose = document.querySelector("[data-payment-not-received-close]");
    const paymentRetry = document.querySelector("[data-payment-retry]");
    const paymentSuccessDialog = document.querySelector("[data-payment-success-dialog]");
    const paymentCompleteDialog = document.querySelector("[data-payment-complete-dialog]");
    const continueShoppingButton = document.querySelector("[data-continue-shopping]");
    const goToOrdersButton = document.querySelector("[data-go-to-orders]");
    const ordersGrid = document.querySelector("[data-orders-grid]");
    const ordersEmpty = document.querySelector("[data-orders-empty]");
    const savedFavorites = JSON.parse(localStorage.getItem("novaHiveFavorites") || "[]");
    const savedCartItems = JSON.parse(localStorage.getItem("novaHiveCart") || "[]");
    const savedRecentlyViewed = JSON.parse(localStorage.getItem("novaHiveRecentlyViewed") || "[]");
    const savedPaymentMethod = localStorage.getItem("novaHivePaymentMethod");
    const wishlistGrid = document.querySelector("[data-wishlist-grid]");
    const wishlistEmpty = document.querySelector("[data-wishlist-empty]");
    const recentlyViewedGrid = document.querySelector("[data-recently-viewed-grid]");
    const recentlyViewedEmpty = document.querySelector("[data-recently-viewed-empty]");
    const productViewDialog = document.querySelector("[data-product-view-dialog]");
    const productViewImage = document.querySelector("[data-product-view-image]");
    const productViewTitle = document.querySelector("[data-product-view-title]");
    const zoomOutButton = document.querySelector("[data-zoom-out]");
    const zoomInButton = document.querySelector("[data-zoom-in]");
    const zoomResetButton = document.querySelector("[data-zoom-reset]");
    const paymentMethods = ["bank-transfer", "card", "cash-on-delivery"];
    const maxCartQuantity = 99;
    let activeCategory = "all";
    let favoritesOnly = false;
    let checkoutAddress = "";
    let bankReceiptSelected = false;
    let bankVerificationTimeout = null;
    let paymentProgressTimeout = null;

    if (!Array.isArray(savedFavorites) || savedFavorites.some((id) => !products.some((product) => product.id === id))) {
        throw new Error("Saved Nova Hive favourites contain an unknown product.");
    }

    if (!Array.isArray(savedCartItems)) {
        throw new Error("Saved Nova Hive cart contains invalid product data.");
    }

    if (
        !Array.isArray(savedRecentlyViewed)
        || savedRecentlyViewed.some((id) => !products.some((product) => product.id === id))
    ) {
        throw new Error("Saved Nova Hive recently viewed products contain an unknown product.");
    }

    const favorites = new Set(savedFavorites);
    const recentlyViewed = Array.from(new Set(savedRecentlyViewed)).slice(0, 10);
    const cartItems = new Map();

    savedCartItems.forEach((savedItem) => {
        const id = typeof savedItem === "string" ? savedItem : savedItem && savedItem.id;
        const quantity = typeof savedItem === "string" ? 1 : savedItem && savedItem.quantity;
        if (
            !products.some((product) => product.id === id)
            || !Number.isInteger(quantity)
            || quantity < 1
            || quantity > maxCartQuantity
        ) {
            throw new Error("Saved Nova Hive cart contains invalid product data.");
        }
        cartItems.set(id, (cartItems.get(id) || 0) + quantity);
        if (cartItems.get(id) > maxCartQuantity) {
            throw new Error("Saved Nova Hive cart contains an invalid quantity.");
        }
    });

    if (paymentMethods.includes(savedPaymentMethod)) {
        paymentMethod.value = savedPaymentMethod;
    }

    function saveCart() {
        localStorage.setItem("novaHiveCart", JSON.stringify(
            Array.from(cartItems, ([id, quantity]) => ({ id, quantity }))
        ));
    }

    function loadOrders() {
        const savedOrders = JSON.parse(localStorage.getItem("novaHiveOrders") || "[]");
        if (!Array.isArray(savedOrders)) {
            throw new Error("Saved Nova Hive orders contain invalid data.");
        }
        return savedOrders;
    }

    function renderOrders() {
        if (!ordersGrid || !ordersEmpty) {
            return;
        }
        const orders = loadOrders();
        ordersGrid.replaceChildren();
        ordersEmpty.hidden = orders.length > 0;
        orders.forEach((order) => {
            const card = document.createElement("article");
            card.className = "order-card";
            const heading = document.createElement("div");
            heading.className = "order-card-heading";
            const title = document.createElement("h2");
            title.textContent = "Order " + order.id;
            const status = document.createElement("span");
            status.className = "order-status";
            status.textContent = order.status;
            heading.append(title, status);
            const details = document.createElement("p");
            details.textContent = order.items.map((item) => item.quantity + " × " + item.name).join(", ");
            const footer = document.createElement("div");
            footer.className = "order-card-footer";
            const date = document.createElement("span");
            date.textContent = new Date(order.createdAt).toLocaleDateString();
            const total = document.createElement("strong");
            total.textContent = formatPrice(order.total);
            footer.append(date, total);
            card.append(heading, details, footer);
            ordersGrid.append(card);
        });
    }

    function createOrder(paymentMethodValue, address, status) {
        const orderItems = Array.from(cartItems, ([id, quantity]) => {
            const product = products.find((item) => item.id === id);
            return {
                id,
                name: product.name,
                quantity,
                price: product.price
            };
        });
        const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const order = {
            id: "NH-" + Date.now().toString().slice(-8),
            createdAt: new Date().toISOString(),
            status,
            paymentMethod: paymentMethodValue,
            address,
            total,
            items: orderItems
        };
        const orders = loadOrders();
        orders.unshift(order);
        localStorage.setItem("novaHiveOrders", JSON.stringify(orders));
        renderOrders();
        return order;
    }

    function showPaymentSuccess(paymentMethodValue, address, status) {
        if (paymentProgressTimeout) {
            window.clearTimeout(paymentProgressTimeout);
        }
        if (paymentProcessingDialog && paymentProcessingDialog.open) {
            paymentProcessingDialog.close();
        }
        createOrder(paymentMethodValue, address, status);
        cartItems.clear();
        saveCart();
        renderCart();
        if (paymentSuccessDialog) {
            paymentSuccessDialog.showModal();
            window.setTimeout(() => {
                if (paymentSuccessDialog.open) {
                    paymentSuccessDialog.close();
                }
                if (paymentCompleteDialog && !paymentCompleteDialog.open) {
                    paymentCompleteDialog.showModal();
                }
            }, 1700);
        }
    }

    function showPaymentProcessing(message) {
        if (!paymentProcessingDialog) {
            return;
        }
        paymentProcessingMessage.textContent = message;
        paymentProgressSteps.forEach((step) => step.classList.remove("is-active", "is-complete"));
        if (paymentProgressSteps[0]) {
            paymentProgressSteps[0].classList.add("is-active");
        }
        if (paymentProgressTimeout) {
            window.clearTimeout(paymentProgressTimeout);
        }
        paymentProgressTimeout = window.setTimeout(() => {
            paymentProgressSteps.forEach((step, index) => {
                step.classList.toggle("is-complete", index < 1);
                step.classList.toggle("is-active", index === 1);
            });
        }, 500);
        if (!paymentProcessingDialog.open) {
            paymentProcessingDialog.showModal();
        }
    }

    function openPaymentDetails(method) {
        if (method === "bank-transfer") {
            bankTransferTotal.textContent = cartTotal.textContent;
            bankReceiptInput.value = "";
            bankReceiptName.textContent = "No file selected";
            bankReceiptSelected = false;
            bankTransferError.hidden = true;
            bankTransferDialog.showModal();
            return;
        }
        if (method === "card") {
            cardPaymentError.hidden = true;
            cardPaymentDialog.showModal();
            cardholderInput.focus();
            return;
        }
        if (method === "cash-on-delivery") {
            cashDeliveryTotal.textContent = cartTotal.textContent;
            cashDeliveryDialog.showModal();
        }
    }

    async function saveCheckoutAddress(address) {
        const profile = currentProfile || await profileRequest();
        const savedProfile = await profileRequest({
            name: profile.name,
            surname: profile.surname || "",
            phone: profile.phone || "",
            address,
            gender: profile.gender || "",
            profile_image: profile.profile_image || ""
        });
        displayProfile(savedProfile, true);
        checkoutAddress = address;
    }

    function cardNumberIsValid(value) {
        const digits = value.replace(/\D/g, "");
        if (digits.length < 12 || digits.length > 19) {
            return false;
        }
        let sum = 0;
        let doubleDigit = false;
        for (let index = digits.length - 1; index >= 0; index -= 1) {
            let digit = Number(digits[index]);
            if (doubleDigit) {
                digit *= 2;
                if (digit > 9) {
                    digit -= 9;
                }
            }
            sum += digit;
            doubleDigit = !doubleDigit;
        }
        return sum % 10 === 0;
    }

    function cardExpiryIsValid(value) {
        const match = /^(\d{2})\/(\d{2})$/.exec(value);
        if (!match) {
            return false;
        }
        const month = Number(match[1]);
        const year = 2000 + Number(match[2]);
        if (month < 1 || month > 12) {
            return false;
        }
        const now = new Date();
        const expiryEnd = new Date(year, month, 0, 23, 59, 59);
        return expiryEnd >= now;
    }

    if (
        savedCartItems.length !== cartItems.size
        || savedCartItems.some((item) => typeof item === "string")
    ) {
        saveCart();
    }

    function showShoppingNotice(message) {
        shoppingNotice.textContent = message;
    }

    let productViewZoom = 1;
    let productViewOffsetX = 0;
    let productViewOffsetY = 0;
    let productViewPointer = null;
    let productViewDragOrigin = null;

    function updateProductViewTransform() {
        productViewImage.style.transform =
            "translate(" + productViewOffsetX + "px, " + productViewOffsetY + "px) scale(" + productViewZoom + ")";
        if (zoomOutButton) {
            zoomOutButton.disabled = productViewZoom <= 1;
        }
        if (zoomInButton) {
            zoomInButton.disabled = productViewZoom >= 3;
        }
    }

    function setProductViewZoom(nextZoom) {
        productViewZoom = Math.min(3, Math.max(1, nextZoom));
        if (productViewZoom === 1) {
            productViewOffsetX = 0;
            productViewOffsetY = 0;
        }
        updateProductViewTransform();
    }

    function openProductViewer(product) {
        if (!productViewDialog || !productViewImage || !["bags", "shoes"].includes(product.category)) {
            return;
        }
        productViewImage.src = product.image;
        productViewImage.alt = product.imageAlt;
        productViewTitle.textContent = product.name;
        productViewOffsetX = 0;
        productViewOffsetY = 0;
        setProductViewZoom(1);
        productViewDialog.showModal();
    }

    function renderSavedProducts(container, productIds, emptyMessage) {
        if (!container) {
            return;
        }
        container.replaceChildren();
        const savedProducts = productIds
            .map((id) => products.find((product) => product.id === id))
            .filter(Boolean);
        if (emptyMessage) {
            emptyMessage.hidden = savedProducts.length > 0;
        }
        savedProducts.forEach((product) => {
            const card = document.createElement("article");
            card.className = "saved-product-card";
            const image = document.createElement("img");
            image.src = product.image;
            image.alt = product.imageAlt;
            image.loading = "lazy";
            if (["bags", "shoes"].includes(product.category)) {
                const viewButton = document.createElement("button");
                viewButton.className = "saved-product-image";
                viewButton.type = "button";
                viewButton.dataset.viewProduct = product.id;
                viewButton.setAttribute("aria-label", "View " + product.name);
                viewButton.append(image);
                card.append(viewButton);
            } else {
                card.append(image);
            }
            const details = document.createElement("div");
            details.className = "saved-product-details";
            const name = document.createElement("h2");
            name.textContent = product.name;
            const category = document.createElement("p");
            category.textContent = product.category;
            details.append(name, category);
            card.append(details);
            container.append(card);
        });
    }

    function renderWishlist() {
        renderSavedProducts(wishlistGrid, Array.from(favorites), wishlistEmpty);
    }

    function renderRecentlyViewed() {
        renderSavedProducts(recentlyViewedGrid, recentlyViewed, recentlyViewedEmpty);
    }

    if (zoomInButton) {
        zoomInButton.addEventListener("click", () => setProductViewZoom(productViewZoom + 0.5));
    }
    if (zoomOutButton) {
        zoomOutButton.addEventListener("click", () => setProductViewZoom(productViewZoom - 0.5));
    }
    if (zoomResetButton) {
        zoomResetButton.addEventListener("click", () => setProductViewZoom(1));
    }
    const productViewClose = document.querySelector("[data-product-view-close]");
    if (productViewClose) {
        productViewClose.addEventListener("click", () => productViewDialog.close());
    }
    if (productViewImage) {
        productViewImage.addEventListener("pointerdown", (event) => {
            if (productViewZoom <= 1) {
                return;
            }
            productViewPointer = event.pointerId;
            productViewDragOrigin = {
                x: event.clientX - productViewOffsetX,
                y: event.clientY - productViewOffsetY
            };
            productViewImage.setPointerCapture(event.pointerId);
        });
        productViewImage.addEventListener("pointermove", (event) => {
            if (productViewPointer !== event.pointerId || !productViewDragOrigin) {
                return;
            }
            productViewOffsetX = event.clientX - productViewDragOrigin.x;
            productViewOffsetY = event.clientY - productViewDragOrigin.y;
            updateProductViewTransform();
        });
        productViewImage.addEventListener("pointerup", (event) => {
            if (productViewPointer === event.pointerId) {
                productViewPointer = null;
                productViewDragOrigin = null;
            }
        });
        productViewImage.addEventListener("pointercancel", () => {
            productViewPointer = null;
            productViewDragOrigin = null;
        });
    }

    function moveCategoryIndicator() {
        const activeButton = Array.from(categoryButtons).find((button) => button.dataset.categoryFilter === activeCategory);
        if (!activeButton || !categoryIndicator) {
            return;
        }

        categoryIndicator.style.width = activeButton.offsetWidth + "px";
        categoryIndicator.style.transform = "translateX(" + activeButton.offsetLeft + "px)";

        const left = activeButton.offsetLeft;
        const right = left + activeButton.offsetWidth;
        if (left < categoryContainer.scrollLeft || right > categoryContainer.scrollLeft + categoryContainer.clientWidth) {
            categoryContainer.scrollTo({
                left: Math.max(0, left - (categoryContainer.clientWidth - activeButton.offsetWidth) / 2),
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
            });
        }
    }

    function renderCart() {
        cartList.replaceChildren();
        let total = 0;
        let itemCount = 0;

        cartItems.forEach((quantity, id) => {
            const product = products.find((item) => item.id === id);
            const lineTotal = product.price * quantity;
            total += lineTotal;
            itemCount += quantity;

            const row = document.createElement("li");
            row.className = "cart-item";

            const details = document.createElement("div");
            details.className = "cart-item-details";

            const name = document.createElement("span");
            name.className = "cart-item-name";
            name.textContent = product.name;

            const unitPrice = document.createElement("span");
            unitPrice.className = "cart-item-price";
            unitPrice.textContent = formatPrice(product.price) + " " + translateUi("each");

            details.append(name, unitPrice);

            const quantityControls = document.createElement("div");
            quantityControls.className = "cart-quantity-controls";

            const decreaseButton = document.createElement("button");
            decreaseButton.className = "cart-quantity-button";
            decreaseButton.type = "button";
            decreaseButton.dataset.cartQuantityAction = "decrease";
            decreaseButton.dataset.cartItemId = id;
            decreaseButton.setAttribute("aria-label", "Remove one " + product.name);
            decreaseButton.textContent = "−";

            const quantityLabel = document.createElement("span");
            quantityLabel.className = "cart-quantity";
            quantityLabel.textContent = String(quantity);

            const increaseButton = document.createElement("button");
            increaseButton.className = "cart-quantity-button";
            increaseButton.type = "button";
            increaseButton.dataset.cartQuantityAction = "increase";
            increaseButton.dataset.cartItemId = id;
            increaseButton.setAttribute(
                "aria-label",
                quantity >= maxCartQuantity
                    ? "Maximum quantity reached for " + product.name
                    : "Add one " + product.name
            );
            increaseButton.disabled = quantity >= maxCartQuantity;
            increaseButton.textContent = "+";

            quantityControls.append(decreaseButton, quantityLabel, increaseButton);

            const linePrice = document.createElement("span");
            linePrice.className = "cart-line-total";
            linePrice.textContent = formatPrice(lineTotal);

            const removeButton = document.createElement("button");
            removeButton.className = "cart-remove";
            removeButton.type = "button";
            removeButton.dataset.removeCartId = id;
            removeButton.setAttribute("aria-label", "Remove " + product.name + " from cart");
            const removeIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            removeIcon.setAttribute("viewBox", "0 0 24 24");
            removeIcon.setAttribute("aria-hidden", "true");
            const removePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
            removePath.setAttribute("d", "M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3");
            removeIcon.append(removePath);
            removeButton.append(removeIcon);

            row.append(details, quantityControls, linePrice, removeButton);
            cartList.append(row);
        });

        cartCount.textContent = String(itemCount);
        cartItemCount.textContent = itemCount + " " + translateUi(itemCount === 1 ? "item" : "items");
        cartTotal.textContent = formatPrice(total);
        cartEmptyMessage.hidden = itemCount > 0;
        cartList.hidden = itemCount === 0;
        checkoutButton.disabled = itemCount === 0;
    }

    let cartAnimationTimeout;
    let cartToastTimeout;
    let cartToastRemovalTimeout;

    function animateCartAdd(sourceButton) {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        const cartIcon = cartToggle.querySelector(".cart-icon");
        const source = sourceButton.getBoundingClientRect();
        const destination = cartIcon.getBoundingClientRect();
        const flyItem = document.createElement("span");
        flyItem.className = "cart-fly-item";
        flyItem.setAttribute("aria-hidden", "true");
        flyItem.textContent = "+1";
        flyItem.style.setProperty("--fly-start-x", source.left + source.width / 2 + "px");
        flyItem.style.setProperty("--fly-start-y", source.top + source.height / 2 + "px");
        flyItem.style.setProperty("--fly-end-x", destination.left + destination.width / 2 + "px");
        flyItem.style.setProperty("--fly-end-y", destination.top + destination.height / 2 + "px");
        document.body.append(flyItem);
        flyItem.addEventListener("animationend", () => flyItem.remove(), { once: true });

        cartToggle.classList.remove("is-cart-bouncing");
        cartCount.classList.remove("cart-count-pop");
        void cartToggle.offsetWidth;
        cartToggle.classList.add("is-cart-bouncing");
        cartCount.classList.add("cart-count-pop");
        sourceButton.classList.remove("is-add-feedback");
        void sourceButton.offsetWidth;
        sourceButton.classList.add("is-add-feedback");

        window.clearTimeout(cartAnimationTimeout);
        cartAnimationTimeout = window.setTimeout(() => {
            cartToggle.classList.remove("is-cart-bouncing");
            cartCount.classList.remove("cart-count-pop");
        }, 700);
    }

    function showCartNotification(sourceButton, product) {
        window.clearTimeout(cartToastTimeout);
        window.clearTimeout(cartToastRemovalTimeout);
        document.querySelectorAll(".cart-add-toast").forEach((toast) => toast.remove());

        const toast = document.createElement("div");
        toast.className = "cart-add-toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        toast.setAttribute("aria-atomic", "true");

        const checkmark = document.createElement("span");
        checkmark.className = "cart-toast-check";
        checkmark.setAttribute("aria-hidden", "true");
        checkmark.textContent = "✓";

        const copy = document.createElement("div");
        copy.className = "cart-toast-copy";

        const title = document.createElement("strong");
        title.textContent = "Added to your cart.";

        const itemName = document.createElement("span");
        itemName.textContent = product.name;

        copy.append(title, itemName);
        toast.append(checkmark, copy);
        document.body.append(toast);

        const source = sourceButton.getBoundingClientRect();
        const toastWidth = toast.offsetWidth;
        const toastHeight = toast.offsetHeight;
        const left = Math.max(12, Math.min(
            source.left + source.width / 2 - toastWidth / 2,
            window.innerWidth - toastWidth - 12
        ));
        let top = source.top - toastHeight - 10;

        if (top < 12) {
            top = Math.min(source.bottom + 10, window.innerHeight - toastHeight - 12);
        }

        toast.style.left = left + "px";
        toast.style.top = top + "px";
        void toast.offsetWidth;
        toast.classList.add("is-visible");

        cartToastTimeout = window.setTimeout(() => {
            toast.classList.remove("is-visible");
            toast.classList.add("is-leaving");
            cartToastRemovalTimeout = window.setTimeout(() => toast.remove(), 240);
        }, 2200);
    }

    function renderProducts() {
        const query = searchInput.value.trim().toLowerCase();
        const visibleProducts = products.filter((product) => {
            const matchesCategory = activeCategory === "all" || product.category === activeCategory;
            const matchesFavorites = !favoritesOnly || favorites.has(product.id);
            const searchableText = (product.name + " " + product.category + " " + product.keywords).toLowerCase();

            return matchesCategory && matchesFavorites && searchableText.includes(query);
        });

        productGrid.replaceChildren();

        visibleProducts.forEach((product) => {
            const card = document.createElement("article");
            card.className = "product-card";

            const imageWrap = document.createElement("div");
            imageWrap.className = "product-image-wrap";

            const image = document.createElement("img");
            image.className = "product-image";
            image.src = product.image;
            image.alt = product.imageAlt;
            image.loading = "lazy";

            const favoriteButton = document.createElement("button");
            const isFavorite = favorites.has(product.id);
            favoriteButton.className = "favorite-toggle" + (isFavorite ? " is-favorite" : "");
            favoriteButton.type = "button";
            favoriteButton.dataset.favoriteId = product.id;
            favoriteButton.setAttribute("aria-label", (isFavorite ? "Remove " : "Add ") + product.name + " " + (isFavorite ? "from" : "to") + " favourites");
            favoriteButton.setAttribute("aria-pressed", String(isFavorite));
            favoriteButton.textContent = isFavorite ? "★" : "☆";

            if (["bags", "shoes"].includes(product.category)) {
                const viewButton = document.createElement("button");
                viewButton.className = "product-image-open";
                viewButton.type = "button";
                viewButton.dataset.viewProduct = product.id;
                viewButton.setAttribute("aria-label", "Zoom in on " + product.name);
                viewButton.append(image);
                imageWrap.append(viewButton, favoriteButton);
            } else {
                imageWrap.append(image, favoriteButton);
            }

            const details = document.createElement("div");
            details.className = "product-details";

            const category = document.createElement("p");
            category.className = "product-category";
            category.textContent = translateUi(product.category);

            const name = document.createElement("h2");
            name.textContent = product.name;

            const price = document.createElement("p");
            price.className = "product-price";
            price.textContent = formatPrice(product.price);

            const addButton = document.createElement("button");
            addButton.className = "button button-dark product-add";
            addButton.type = "button";
            addButton.dataset.addToCart = product.id;
            const quantityInCart = cartItems.get(product.id) || 0;
            addButton.textContent = translateUi(quantityInCart ? "Already in cart" : "Add to cart");
            addButton.disabled = quantityInCart > 0;
            addButton.classList.toggle("is-in-cart", quantityInCart > 0);
            addButton.setAttribute(
                "aria-label",
                quantityInCart ? product.name + " is already in your cart" : "Add " + product.name + " to cart"
            );

            details.append(category, name, price, addButton);
            card.append(imageWrap, details);
            productGrid.append(card);
        });

        noProductsMessage.hidden = visibleProducts.length > 0;
        if (visibleProducts.length === 0) {
            noProductsMessage.textContent = translateUi(favoritesOnly
                ? "No favourites yet. Tap the star on a product to save it."
                : "No products match your search.");
        }

        favoriteCount.textContent = String(favorites.size);
        renderWishlist();
        moveCategoryIndicator();
    }

    categoryButtons.forEach((button) => {
        button.addEventListener("click", () => {
            favoritesOnly = false;
            activeCategory = button.dataset.categoryFilter;
            categoryButtons.forEach((item) => {
                const isActive = item === button;
                item.classList.toggle("active", isActive);
                item.setAttribute("aria-pressed", String(isActive));
            });

            window.addEventListener("resize", moveCategoryIndicator);
            renderProducts();
        });
    });

    const dashboardHomeLink = document.querySelector("[data-dashboard-home]");
    if (dashboardHomeLink) {
        dashboardHomeLink.addEventListener("click", () => {
            favoritesOnly = false;
            activeCategory = "all";
            searchInput.value = "";
            categoryButtons.forEach((button) => {
                const isAll = button.dataset.categoryFilter === "all";
                button.classList.toggle("active", isAll);
                button.setAttribute("aria-pressed", String(isAll));
            });
            renderProducts();
        });
    }

    searchInput.addEventListener("input", renderProducts);

    document.querySelector(".dashboard-main").addEventListener("click", (event) => {
        const viewButton = event.target.closest("[data-view-product]");
        if (viewButton) {
            const product = products.find((item) => item.id === viewButton.dataset.viewProduct);
            if (!product) {
                throw new Error("Cannot view an unknown Nova Hive product.");
            }
            const previousViewIndex = recentlyViewed.indexOf(product.id);
            if (previousViewIndex !== -1) {
                recentlyViewed.splice(previousViewIndex, 1);
            }
            recentlyViewed.unshift(product.id);
            recentlyViewed.splice(10);
            localStorage.setItem("novaHiveRecentlyViewed", JSON.stringify(recentlyViewed));
            renderRecentlyViewed();
            openProductViewer(product);
            return;
        }

        const favoriteButton = event.target.closest("[data-favorite-id]");
        if (favoriteButton) {
            const id = favoriteButton.dataset.favoriteId;
            if (favorites.has(id)) {
                favorites.delete(id);
            } else {
                favorites.add(id);
            }
            localStorage.setItem("novaHiveFavorites", JSON.stringify(Array.from(favorites)));
            renderProducts();
            return;
        }

        const addButton = event.target.closest("[data-add-to-cart]");
        if (addButton) {
            const productId = addButton.dataset.addToCart;
            const product = products.find((item) => item.id === productId);
            if (!product) {
                throw new Error("Cannot add an unknown Nova Hive product to the cart.");
            }

            const quantity = cartItems.get(productId) || 0;
            if (quantity > 0) {
                showShoppingNotice(product.name + " is already in your cart. Use the cart controls to change the quantity.");
                return;
            }

            cartItems.set(productId, 1);
            saveCart();
            renderCart();
            addButton.textContent = "Already in cart";
            addButton.disabled = true;
            addButton.classList.add("is-in-cart");
            addButton.setAttribute("aria-label", product.name + " is already in your cart");
            animateCartAdd(addButton);
            showCartNotification(addButton, product);
        }
    });

    document.querySelectorAll("[data-favorites-filter]").forEach((favoritesLink) => {
        favoritesLink.addEventListener("click", () => {
            favoritesOnly = true;
            activeCategory = "all";
            searchInput.value = "";
            categoryButtons.forEach((button) => {
                const isAll = button.dataset.categoryFilter === "all";
                button.classList.toggle("active", isAll);
                button.setAttribute("aria-pressed", String(isAll));
            });
            renderProducts();
        });
    });

    cartToggle.addEventListener("click", () => {
        if (cartPanel.open) {
            cartPanel.close();
            return;
        }
        const notificationPanel = document.querySelector("[data-notification-panel]");
        if (notificationPanel && notificationPanel.open) {
            notificationPanel.close();
        }
        positionCartPanel();
        cartPanel.showModal();
        positionCartPanel();
        positionPanelToggle(cartPanel, cartToggle);
        cartToggle.setAttribute("aria-expanded", "true");
        if (cartClose) {
            cartClose.focus();
        }
    });

    cartPanel.addEventListener("close", () => {
        cartToggle.setAttribute("aria-expanded", "false");
        const cartWrap = cartToggle.closest(".cart-wrap");
        if (cartWrap) {
            restorePanelToggle(cartToggle, cartWrap);
        }
        cartToggle.focus();
    });

    function positionCartPanel() {
        const toggleRect = cartToggle.getBoundingClientRect();
        const viewportWidth = document.documentElement.clientWidth;
        const panelWidth = Math.min(460, Math.max(0, viewportWidth - 28));
        const desiredRight = viewportWidth - toggleRect.right;
        const maximumRight = Math.max(14, viewportWidth - panelWidth - 14);
        const panelRight = Math.max(14, Math.min(desiredRight, maximumRight));
        const desiredTop = toggleRect.bottom + 12;
        const opensAbove = window.innerHeight - desiredTop < 160;
        const panelTop = opensAbove
            ? Math.max(12, toggleRect.top - Math.min(window.innerHeight * 0.6, 360) - 12)
            : desiredTop;
        const caretRight = Math.max(
            20,
            Math.min(desiredRight - panelRight + toggleRect.width / 2, panelWidth - 20)
        );
        cartPanel.classList.toggle("opens-above", opensAbove);
        cartPanel.style.setProperty("--cart-panel-top", panelTop + "px");
        cartPanel.style.setProperty("--cart-panel-right", panelRight + "px");
        cartPanel.style.setProperty("--cart-caret-right", caretRight + "px");
    }

    window.addEventListener("resize", () => {
        if (cartPanel.open) {
            positionCartPanel();
            positionPanelToggle(cartPanel, cartToggle);
        }
    });

    if (cartClose) {
        cartClose.addEventListener("click", () => cartPanel.close());
    }

    cartPanel.addEventListener("click", (event) => {
        if (event.target === cartPanel) {
            cartPanel.close();
        }
    });

    document.addEventListener("click", (event) => {
        if (
            cartPanel.open &&
            !paymentPrompt.open &&
            !event.target.closest(".cart-wrap, [data-cart-panel]")
        ) {
            cartPanel.close();
        }
    }, true);

    cartList.addEventListener("click", (event) => {
        const removeButton = event.target.closest("[data-remove-cart-id]");
        if (removeButton) {
            cartItems.delete(removeButton.dataset.removeCartId);
        } else {
            const quantityButton = event.target.closest("[data-cart-quantity-action]");
            if (!quantityButton) {
                return;
            }

            const id = quantityButton.dataset.cartItemId;
            const quantity = cartItems.get(id);
            if (!quantity) {
                return;
            }
            if (quantityButton.dataset.cartQuantityAction === "increase") {
                if (quantity >= maxCartQuantity) {
                    return;
                }
                cartItems.set(id, quantity + 1);
            } else if (quantityButton.dataset.cartQuantityAction === "decrease") {
                if (quantity === 1) {
                    cartItems.delete(id);
                } else {
                    cartItems.set(id, quantity - 1);
                }
            } else {
                return;
            }
        }

        saveCart();
        renderCart();
        renderProducts();
    });

    paymentMethod.addEventListener("change", () => {
        if (paymentMethods.includes(paymentMethod.value)) {
            localStorage.setItem("novaHivePaymentMethod", paymentMethod.value);
        } else {
            localStorage.removeItem("novaHivePaymentMethod");
        }
    });

    if (addressCancel) {
        addressCancel.addEventListener("click", () => addressDialog.close());
    }

    if (addressForm) {
        addressForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            const address = checkoutAddressInput.value.trim();
            addressError.hidden = true;
            if (!address || address.length > 300) {
                addressError.textContent = "Enter a delivery address between 1 and 300 characters.";
                addressError.hidden = false;
                return;
            }
            const submitButton = addressForm.querySelector("[data-address-submit]");
            submitButton.disabled = true;
            try {
                await saveCheckoutAddress(address);
                addressDialog.close();
                showPaymentProcessing("Saving your delivery details...");
                window.setTimeout(() => {
                    if (paymentProcessingDialog.open) {
                        paymentProcessingDialog.close();
                    }
                    openPaymentDetails(paymentMethod.value);
                }, 900);
            } catch (error) {
                addressError.textContent = error.message;
                addressError.hidden = false;
            } finally {
                submitButton.disabled = false;
            }
        });
    }

    if (bankReceiptInput) {
        bankReceiptInput.addEventListener("change", () => {
            const file = bankReceiptInput.files[0];
            bankReceiptSelected = Boolean(file);
            bankReceiptName.textContent = file ? file.name : "No file selected";
            bankTransferError.hidden = true;
        });
    }

    if (bankTransferCancel) {
        bankTransferCancel.addEventListener("click", () => bankTransferDialog.close());
    }

    if (bankTransferSubmit) {
        bankTransferSubmit.addEventListener("click", () => {
            bankTransferDialog.close();
            showPaymentProcessing(
                bankReceiptSelected
                    ? "Verifying your uploaded receipt..."
                    : "Waiting for your bank transfer to be confirmed..."
            );
            if (bankVerificationTimeout) {
                window.clearTimeout(bankVerificationTimeout);
            }
            if (bankReceiptSelected) {
                window.setTimeout(() => {
                    showPaymentSuccess("bank-transfer", checkoutAddress, "Paid");
                }, 1400);
            } else {
                bankVerificationTimeout = window.setTimeout(() => {
                    if (paymentProcessingDialog.open) {
                        paymentProcessingDialog.close();
                    }
                    if (!paymentNotReceivedDialog.open) {
                        paymentNotReceivedDialog.showModal();
                    }
                }, 12 * 1000);
            }
        });
    }

    if (cardPaymentForm) {
        cardNumberInput.addEventListener("input", () => {
            const digits = cardNumberInput.value.replace(/\D/g, "").slice(0, 19);
            cardNumberInput.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
        });
        cardExpiryInput.addEventListener("input", () => {
            const digits = cardExpiryInput.value.replace(/\D/g, "").slice(0, 4);
            cardExpiryInput.value = digits.length > 2
                ? digits.slice(0, 2) + "/" + digits.slice(2)
                : digits;
        });
        cardCvcInput.addEventListener("input", () => {
            cardCvcInput.value = cardCvcInput.value.replace(/\D/g, "").slice(0, 4);
        });
        cardPaymentForm.addEventListener("submit", (event) => {
            event.preventDefault();
            cardPaymentError.hidden = true;
            const cardNumber = cardNumberInput.value;
            const cvc = cardCvcInput.value;
            if (
                cardholderInput.value.trim().length < 2 ||
                !cardNumberIsValid(cardNumber) ||
                !cardExpiryIsValid(cardExpiryInput.value) ||
                !/^\d{3,4}$/.test(cvc)
            ) {
                cardPaymentError.textContent =
                    "Check the cardholder name, card number, expiry date, and CVC, then try again.";
                cardPaymentError.hidden = false;
                return;
            }
            cardPaymentDialog.close();
            showPaymentProcessing("Confirming your card payment...");
            window.setTimeout(() => {
                showPaymentSuccess("card", checkoutAddress, "Paid");
            }, 1400);
        });
    }

    if (cardPaymentCancel) {
        cardPaymentCancel.addEventListener("click", () => cardPaymentDialog.close());
    }

    if (cashDeliveryCancel) {
        cashDeliveryCancel.addEventListener("click", () => cashDeliveryDialog.close());
    }

    if (cashDeliverySubmit) {
        cashDeliverySubmit.addEventListener("click", () => {
            cashDeliveryDialog.close();
            showPaymentProcessing("Preparing your cash-on-delivery order...");
            window.setTimeout(() => {
                showPaymentSuccess("cash-on-delivery", checkoutAddress, "Pay on delivery");
            }, 1400);
        });
    }

    if (paymentNotReceivedClose) {
        paymentNotReceivedClose.addEventListener("click", () => paymentNotReceivedDialog.close());
    }

    if (paymentRetry) {
        paymentRetry.addEventListener("click", () => {
            paymentNotReceivedDialog.close();
            openPaymentDetails("bank-transfer");
        });
    }

    if (continueShoppingButton) {
        continueShoppingButton.addEventListener("click", () => {
            paymentCompleteDialog.close();
            const shoppingLink = document.querySelector('[data-dashboard-nav][data-view="shopping-dashboard"]');
            if (shoppingLink) {
                shoppingLink.click();
            }
        });
    }

    if (goToOrdersButton) {
        goToOrdersButton.addEventListener("click", () => {
            paymentCompleteDialog.close();
            const ordersLink = document.querySelector('[data-dashboard-nav][data-view="orders"]');
            if (ordersLink) {
                ordersLink.click();
            }
        });
    }

    paymentPromptClose.addEventListener("click", () => paymentPrompt.close());
    paymentPrompt.addEventListener("close", () => checkoutButton.focus());

    paymentPromptAction.addEventListener("click", () => {
        const action = paymentPromptAction.dataset.promptAction;
        paymentPrompt.close();
        if (action === "choose-payment") {
            paymentMethod.focus();
        } else if (action === "signin") {
            openLoginDialog();
        } else {
            checkoutButton.focus();
        }
    });

    checkoutButton.addEventListener("click", () => {
        if (!cartItems.size) {
            return;
        }
        if (!currentUser) {
            openLoginDialog();
            return;
        }
        if (!paymentMethods.includes(paymentMethod.value)) {
            paymentPromptTitle.textContent = "Choose a payment method";
            paymentPromptMessage.textContent = "Select a payment method in your cart before continuing to pay.";
            paymentPromptAction.textContent = "Choose payment method";
            paymentPromptAction.dataset.promptAction = "choose-payment";
            paymentPrompt.showModal();
            paymentPromptAction.focus();
            return;
        }
        if (cartPanel.open) {
            cartPanel.close();
        }
        checkoutAddressInput.value = currentProfile && currentProfile.address
            ? currentProfile.address
            : "";
        addressError.hidden = true;
        addressDialog.showModal();
        checkoutAddressInput.focus();
    });

    document.addEventListener("nova-hive-locale-change", () => {
        renderProducts();
        renderCart();
        translatePage();
    });

    renderProducts();
    renderCart();
    renderRecentlyViewed();
    renderOrders();
}

const dashboardNotice = document.querySelector(".dashboard-notice");

document.querySelectorAll("[data-notice]").forEach((button) => {
    button.addEventListener("click", () => {
        if (dashboardNotice) {
            dashboardNotice.textContent = button.dataset.notice;
        }
    });
});
