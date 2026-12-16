import { z } from "zod";

const businessParamsSchema = z.object({
  businessId: z.uuid(),
});

const industryParamsSchema = z.object({
  businessId: z.uuid(),
  industryId: z.uuid(),
});

const assignIndustrySchema = z
  .object({
    industryId: z.uuid(),
  })
  .strict();

export type AssignIndustryInput = z.infer<typeof assignIndustrySchema>;

export const IndustryValidation = {
  businessParamsSchema,
  industryParamsSchema,
  assignIndustrySchema,
};
