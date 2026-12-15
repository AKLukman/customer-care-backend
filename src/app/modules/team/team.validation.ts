import { z } from "zod";

import { BusinessRole } from "../../../generated/prisma/enums.js";

const invitableRoleSchema = z.enum([BusinessRole.MANAGER, BusinessRole.STAFF]);

const inviteMemberSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),

    role: invitableRoleSchema.default(BusinessRole.STAFF),
  })
  .strict();

const acceptInvitationSchema = z
  .object({
    token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid invitation token"),
  })
  .strict();

const updateMemberRoleSchema = z
  .object({
    role: invitableRoleSchema,
  })
  .strict();

const businessParamsSchema = z.object({
  businessId: z.uuid(),
});

const membershipParamsSchema = z.object({
  businessId: z.uuid(),
  membershipId: z.uuid(),
});

const invitationParamsSchema = z.object({
  businessId: z.uuid(),
  invitationId: z.uuid(),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;

export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;

export type MembershipParams = z.infer<typeof membershipParamsSchema>;

export type InvitationParams = z.infer<typeof invitationParamsSchema>;

export type TeamPagination = z.infer<typeof paginationSchema>;

export const TeamValidation = {
  inviteMemberSchema,
  acceptInvitationSchema,
  updateMemberRoleSchema,
  businessParamsSchema,
  membershipParamsSchema,
  invitationParamsSchema,
  paginationSchema,
};
