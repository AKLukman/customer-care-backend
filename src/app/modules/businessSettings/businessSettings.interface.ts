export interface SettingsRequestMetadata {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface BrandingSettings {
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
}

export interface RegionalSettings {
  currency: string;
  timezone: string;
  country: string;
  locale: string;
}

export interface PublicBusinessBranding
  extends BrandingSettings, RegionalSettings {
  businessName: string;
  slug: string;
}
