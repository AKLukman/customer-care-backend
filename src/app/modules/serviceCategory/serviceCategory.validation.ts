import { z } from "zod";

const createCategorySchema = z
  .object({
    businessIndustryId: z.uuid(),

    name: z.string().trim().min(2).max(100),

    description: z.string().trim().max(2000).optional(),

    sortOrder: z.number().int().min(0).max(10000).default(0),
  })
  .strict();

const updateCategorySchema = createCategorySchema
  .omit({
    businessIndustryId: true,
    sortOrder: true,
  })
  .extend({
    description: z.string().trim().max(2000).nullable().optional(),

    sortOrder: z.number().int().min(0).max(10000).optional(),
  })
  .partial()
  .strict()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "At least one field is required",
  );

const businessParamsSchema = z.object({
  businessId: z.uuid(),
});

const categoryParamsSchema = z.object({
  businessId: z.uuid(),
  categoryId: z.uuid(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const ServiceCategoryValidation = {
  createCategorySchema,
  updateCategorySchema,
  businessParamsSchema,
  categoryParamsSchema,
};
