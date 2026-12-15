export const DEFAULT_BRANDING = {
  logoUrl: null,
  primaryColor: "#1E40AF",
  secondaryColor: "#FFFFFF",
} as const;

export const DEFAULT_REGIONAL_SETTINGS = {
  currency: "GBP",
  timezone: "Europe/London",
  country: "GB",
  locale: "en-GB",
} as const;

export const SUPPORTED_CURRENCIES = ["GBP", "EUR", "USD"] as const;

export const SUPPORTED_COUNTRIES = ["GB", "IE", "US"] as const;

export const SUPPORTED_LOCALES = ["en-GB", "en-IE", "en-US"] as const;
