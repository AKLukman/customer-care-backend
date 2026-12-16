import { z } from "zod";

import {
  ServiceWorkflow,
  ServicePricingType,
  ServiceStatus,
} from "../../../generated/prisma/enums.js";

const serviceFields = z.object({
  categoryId: z.uuid(),

  name: z.string().trim().min(2).max(150),

  description: z.string().trim().max(5000).nullable().optional(),

  workflow: z.enum(ServiceWorkflow),

  pricingType: z.enum(ServicePricingType),

  basePrice: z.number().int().min(0).max(100000000).nullable().optional(),

  priceUnit: z.string().trim().min(1).max(50).nullable().optional(),

  durationMinutes: z.number().int().min(5).max(10080).nullable().optional(),

  imageUrl: z
    .string()
    .max(2048)
    .pipe(z.url())
    .refine((value) => {
      const url = new URL(value);

      return url.protocol === "https:" && !url.username && !url.password;
    }, "Image must use HTTPS")
    .nullable()
    .optional(),

  sortOrder: z.number().int().min(0).max(10000),
});

const createServiceSchema = serviceFields
  .extend({
    sortOrder: serviceFields.shape.sortOrder.default(0),
  })
  .strict();

const updateServiceSchema = serviceFields
  .partial()
  .strict()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "At least one field is required",
  );

const businessParamsSchema = z.object({
  businessId: z.uuid(),
});

const serviceParamsSchema = z.object({
  businessId: z.uuid(),
  serviceId: z.uuid(),
});

const getServicesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  categoryId: z.uuid().optional(),

  status: z.enum(ServiceStatus).optional(),

  search: z.string().trim().max(100).optional(),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;

export type GetServicesQuery = z.infer<typeof getServicesQuerySchema>;

export const ServiceValidation = {
  createServiceSchema,
  updateServiceSchema,
  businessParamsSchema,
  serviceParamsSchema,
  getServicesQuerySchema,
};
