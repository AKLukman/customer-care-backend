import { z } from "zod";

const createBusinessSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Business name must contain at least 2 characters")
      .max(150),

    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(3)
      .max(100)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must contain lowercase letters, numbers and hyphens",
      )
      .optional(),

    email: z.string().trim().toLowerCase().max(254).pipe(z.email()).optional(),

    phone: z
      .string()
      .trim()
      .min(7)
      .max(30)
      .regex(/^\+?[0-9\s().-]+$/, "Invalid phone number")
      .optional(),

    website: z
      .string()
      .trim()
      .max(2048)
      .pipe(z.url())
      .refine(
        (value) => value.startsWith("https://") || value.startsWith("http://"),
        "Website must use HTTP or HTTPS",
      )
      .optional(),

    description: z.string().trim().max(2000).optional(),
  })
  .strict();

const businessParamsSchema = z.object({
  businessId: z.uuid(),
});

const getBusinessesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const updateBusinessSchema = createBusinessSchema
  .omit({
    slug: true,
  })
  .extend({
    email: createBusinessSchema.shape.email.nullable(),
    phone: createBusinessSchema.shape.phone.nullable(),
    website: createBusinessSchema.shape.website.nullable(),
    description: createBusinessSchema.shape.description.nullable(),
  })
  .partial()
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });

export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;

export type BusinessParams = z.infer<typeof businessParamsSchema>;

export type GetBusinessesQuery = z.infer<typeof getBusinessesQuerySchema>;

export const BusinessValidation = {
  createBusinessSchema,
  businessParamsSchema,
  getBusinessesQuerySchema,
  updateBusinessSchema,
};
