import { z } from "zod";

import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_COUNTRIES,
  SUPPORTED_LOCALES,
} from "./businessSettings.constant.js";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Colour must be a valid hexadecimal colour")
  .transform((value) => value.toUpperCase());

const logoUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .pipe(z.url())
  .refine((value) => {
    try {
      const url = new URL(value);

      return url.protocol === "https:" && !url.username && !url.password;
    } catch {
      return false;
    }
  }, "Logo must use a valid HTTPS URL")
  .nullable();

const timezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en-GB", {
        timeZone: value,
      });

      return true;
    } catch {
      return false;
    }
  }, "Invalid timezone");

const businessParamsSchema = z.object({
  businessId: z.uuid(),
});

const updateSettingsSchema = z
  .object({
    logoUrl: logoUrlSchema.optional(),

    primaryColor: hexColorSchema.optional(),

    secondaryColor: hexColorSchema.optional(),

    currency: z.enum(SUPPORTED_CURRENCIES).optional(),

    country: z.enum(SUPPORTED_COUNTRIES).optional(),

    locale: z.enum(SUPPORTED_LOCALES).optional(),

    timezone: timezoneSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one setting must be provided",
  });

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

export const BusinessSettingsValidation = {
  businessParamsSchema,
  updateSettingsSchema,
};
