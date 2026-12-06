/**
 * The auth suite's English text. Override any of it through `<AuthProvider localization>`;
 * plugins add their own namespace, like `passkey`, read with `useLocalization("passkey", …)`.
 */
export const defaultLocalization = {
  common: {
    email: "Email",
    emailPlaceholder: "m@example.com",
    password: "Password",
    name: "Name",
    continue: "Continue",
    cancel: "Cancel",
    save: "Save",
    or: "or",
    openInbox: "Open {provider}",
  },
  validation: {
    nameRequired: "Enter your name.",
    emailRequired: "Enter your email.",
    invalidEmail: "Enter a valid email address.",
    passwordRequired: "Enter your password.",
    passwordTooShort: "Use at least {min} characters.",
    passwordTooLong: "Use at most {max} characters.",
    required: "{field} is required.",
    numberTooSmall: "Use {min} or more.",
    numberTooLarge: "Use {max} or less.",
  },
  captcha: {
    required: "Complete the check to continue.",
  },
  lastUsed: {
    badge: "Last used",
  },
  passwordStrength: {
    label: "Password strength",
    weak: "Weak",
    fair: "Fair",
    good: "Good",
    strong: "Strong",
  },
  signIn: {
    title: "Sign in",
    description: "Welcome back. Sign in to your account.",
    submit: "Sign in",
    rememberMe: "Remember me",
    forgotPassword: "Forgot your password?",
    noAccount: "Don't have an account?",
    signUp: "Sign up",
    providerFailed: "Couldn't sign in with that account. Try again.",
  },
  signUp: {
    title: "Create an account",
    description: "Enter your details to get started.",
    submit: "Create account",
    guestNotice: "You're using a guest account. Sign up to keep what you've done so far.",
    haveAccount: "Already have an account?",
    signIn: "Sign in",
  },
  forgotPassword: {
    title: "Forgot your password?",
    description: "Enter your email and we'll send you a link to reset it.",
    submit: "Send reset link",
    sentTitle: "Check your email",
    sent: "If {email} has an account, a link to reset its password is on its way.",
    resend: "Send again",
    resendIn: "Send again in {seconds}s",
    backToSignIn: "Back to sign in",
  },
  resetPassword: {
    title: "Reset your password",
    description: "Choose a new password for your account.",
    newPassword: "New password",
    submit: "Reset password",
    success: "Your password is reset. Sign in with your new password.",
    invalidTitle: "This link has expired",
    invalid: "Reset links work once and expire. Ask for a new one.",
    requestNew: "Send a new link",
  },
  verifyEmail: {
    title: "Verify your email",
    sent: "We sent a link to {email}. Open it to verify your email.",
    sentNoEmail: "We sent you a link. Open it to verify your email.",
    resend: "Resend email",
    resendIn: "Resend in {seconds}s",
    resent: "Verification email sent.",
    alreadyVerified: "Already verified?",
    signIn: "Sign in",
  },
  signOut: {
    signingOut: "Signing you out…",
  },
  authResult: {
    errorTitle: "Something went wrong",
    errorDescription: "That didn't work. Try again, or sign in to start over.",
    callbackTitle: "You're all set",
    callbackDescription: "Taking you back…",
    continue: "Continue",
    signIn: "Sign in",
    redirecting: "Redirecting…",
  },
  social: {
    continueWith: "Continue with {provider}",
  },
  user: {
    account: "Account",
    settings: "Settings",
    signIn: "Sign in",
    signUp: "Sign up",
    signOut: "Sign out",
    theme: "Theme",
    guest: "Guest",
    guestHint: "Create an account to keep your work.",
  },
  theme: {
    title: "Appearance",
    description: "How the app looks on this device.",
    system: "System",
    light: "Light",
    dark: "Dark",
  },
  settings: {
    title: "Settings",
    account: "Account",
    security: "Security",
  },
  nameCard: {
    title: "Name",
    description: "The name shown on your account.",
    saved: "Name saved.",
  },
  avatarCard: {
    title: "Avatar",
    description: "A picture for your account. Click it to choose a new one.",
    choose: "Choose a picture",
    remove: "Remove",
    crop: "Crop your picture",
    zoom: "Zoom",
    rotate: "Rotate",
    saved: "Avatar saved.",
    removed: "Avatar removed.",
    notAnImage: "Choose an image file, like a JPEG or PNG.",
    tooLarge: "That picture is too large to save. Try a smaller one.",
    uploadFailed: "Couldn't save the picture. Try again.",
  },
  profileCard: {
    title: "Profile",
    description: "More about you.",
    saved: "Profile saved.",
  },
  deleteCard: {
    title: "Delete account",
    description: "Delete your account and everything in it. This can't be undone.",
    start: "Delete account",
    confirmTitle: "Delete your account?",
    confirm:
      "Your account, sessions and connected accounts are deleted at once and can't be recovered.",
    password: "Your password",
    submit: "Delete my account",
    deleted: "Your account is deleted.",
    sentTitle: "Check your email",
    sent: "We sent a link to {email}. Open it to finish deleting your account.",
  },
  freshSession: {
    title: "Confirm it's you",
    description: "For your security, enter your password to continue.",
    descriptionNoPassword: "For your security, sign in again to continue.",
    submit: "Confirm",
    signInAgain: "Sign in again",
    confirmed: "Thanks. Carrying on…",
  },
  emailCard: {
    title: "Email",
    description: "The address you sign in with.",
    newEmail: "New email",
    submit: "Change email",
    sameEmail: "That's already your email.",
    sent: "Check your inbox to confirm the change.",
    changed: "Email changed.",
  },
  passwordCard: {
    title: "Password",
    description: "Use a password you don't use anywhere else.",
    currentPassword: "Current password",
    newPassword: "New password",
    revokeOtherSessions: "Sign out of other devices",
    submit: "Change password",
    changed: "Password changed.",
    noPassword: "Your account doesn't have a password yet. We'll email you a link to set one.",
    sendLink: "Email me a link",
    linkSent: "Check {email} for a link to set your password.",
  },
  sessionsCard: {
    title: "Sessions",
    description: "The devices signed in to your account.",
    device: "Device",
    lastActive: "Last active",
    thisDevice: "This device",
    deviceOn: "{browser} on {os}",
    unknownDevice: "Unknown device",
    revoke: "Sign out",
    revokeDevice: "Sign out {device}",
    revoked: "Signed out {device}.",
    revokeOthers: "Sign out other devices",
    othersRevoked: "Signed out of your other devices.",
  },
  accountsCard: {
    title: "Connected accounts",
    description: "Sign in with these as well as your email.",
    connected: "Connected",
    link: "Connect",
    unlink: "Disconnect",
    linkProvider: "Connect {provider}",
    unlinkProvider: "Disconnect {provider}",
    unlinked: "Disconnected {provider}.",
  },
  errors: {
    generic: "Something went wrong. Try again.",
    tooManyRequests: "Too many attempts. Wait a moment and try again.",
    ACCOUNT_NOT_FOUND: "That account isn't linked.",
    CREDENTIAL_ACCOUNT_NOT_FOUND: "This account has no password yet.",
    EMAIL_ALREADY_VERIFIED: "Your email is already verified.",
    EMAIL_CAN_NOT_BE_UPDATED: "Your email can't be changed.",
    EMAIL_NOT_VERIFIED: "Verify your email before you sign in.",
    FAILED_TO_UNLINK_LAST_ACCOUNT: "You can't unlink your only way to sign in.",
    INVALID_EMAIL: "Enter a valid email address.",
    INVALID_EMAIL_OR_PASSWORD: "That email and password don't match.",
    INVALID_USERNAME_OR_PASSWORD: "That username and password don't match.",
    USERNAME_IS_ALREADY_TAKEN: "That username is taken. Try another.",
    USERNAME_TOO_SHORT: "That username is too short.",
    USERNAME_TOO_LONG: "That username is too long.",
    INVALID_USERNAME: "Use letters, numbers, underscores and dots.",
    INVALID_OTP: "That code isn't right. Check it and try again.",
    OTP_EXPIRED: "That code has expired. Ask for a new one.",
    TOO_MANY_ATTEMPTS: "Too many tries. Ask for a new code.",
    INVALID_CODE: "That code isn't right. Check it and try again.",
    INVALID_TWO_FACTOR_COOKIE: "Your sign in timed out. Sign in again.",
    PASSKEY_NOT_FOUND: "No passkey for this site was found.",
    INVALID_PASSWORD: "That password is incorrect.",
    INVALID_TOKEN: "This link is invalid or has expired.",
    PASSWORD_TOO_LONG: "That password is too long.",
    PASSWORD_TOO_SHORT: "That password is too short.",
    SESSION_EXPIRED: "Your session has expired. Sign in again.",
    VERIFICATION_FAILED: "The check didn't pass. Try again.",
    MISSING_RESPONSE: "Complete the check to continue.",
    ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY: "You're already signed in as a guest.",
    INVALID_SESSION_TOKEN: "That account is signed out. Sign in to it again.",
    SESSION_NOT_FRESH: "Confirm it's you to continue.",
    USER_NOT_FOUND: "That account no longer exists.",
    INVALID_USER: "That link is for a different account.",
    STATE_MISMATCH: "Your sign in timed out. Try again.",
    PLEASE_RESTART_THE_PROCESS: "Your sign in timed out. Start again.",
    UNABLE_TO_LINK_ACCOUNT: "That account can't be linked.",
    ACCOUNT_NOT_LINKED: "That account isn't linked to yours. Sign in first, then connect it.",
    SOCIAL_ACCOUNT_ALREADY_LINKED: "That account is already linked to another user.",
    TOKEN_EXPIRED: "This link has expired.",
    USER_ALREADY_EXISTS: "An account with that email already exists.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "An account with that email already exists.",
  } as Record<string, string> & { generic: string; tooManyRequests: string },
};

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

export type AuthLocalization = Widen<typeof defaultLocalization>;

/** Partial text for any namespace, including plugins' own. */
export type LocalizationOverrides = {
  [N in keyof AuthLocalization]?: Partial<AuthLocalization[N]>;
} & {
  [namespace: string]: Record<string, string> | undefined;
};

/** Fills `{name}` placeholders: `format("Resend in {seconds}s", { seconds: 30 })`. */
export function format(text: string, values: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in values ? String(values[name]) : placeholder,
  );
}

export function mergeLocalization(overrides: LocalizationOverrides = {}): AuthLocalization {
  const merged = { ...defaultLocalization } as AuthLocalization & Record<string, object>;
  for (const [namespace, strings] of Object.entries(overrides)) {
    if (strings) merged[namespace] = { ...merged[namespace], ...strings };
  }
  return merged;
}
