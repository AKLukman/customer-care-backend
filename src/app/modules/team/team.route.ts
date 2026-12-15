import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";

import { authorizeBusiness } from "../../middleware/authorizeBusiness.js";

import validateRequest from "../../middleware/validateRequest.js";

import { BusinessPermission } from "../business/business.permission.js";

import { TeamController } from "./team.controller.js";
import { TeamValidation } from "./team.validation.js";

const router = Router({
  mergeParams: true,
});

router.use(authenticate);

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Retrieve team members
router.get(
  "/",
  validateRequest({
    params: TeamValidation.businessParamsSchema,
    query: TeamValidation.paginationSchema,
  }),
  authorizeBusiness(BusinessPermission.VIEW_TEAM),
  TeamController.getTeamMembers,
);

// Create invitation
router.post(
  "/invitations",
  validateRequest({
    params: TeamValidation.businessParamsSchema,
    body: TeamValidation.inviteMemberSchema,
  }),
  authorizeBusiness(BusinessPermission.INVITE_STAFF),
  TeamController.inviteMember,
);

// Retrieve invitations
router.get(
  "/invitations",
  validateRequest({
    params: TeamValidation.businessParamsSchema,
    query: TeamValidation.paginationSchema,
  }),
  authorizeBusiness(BusinessPermission.VIEW_TEAM),
  TeamController.getInvitations,
);

// Revoke invitation
router.patch(
  "/invitations/:invitationId/revoke",
  validateRequest({
    params: TeamValidation.invitationParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.INVITE_STAFF),
  TeamController.revokeInvitation,
);

// Update membership role
router.patch(
  "/:membershipId/role",
  validateRequest({
    params: TeamValidation.membershipParamsSchema,
    body: TeamValidation.updateMemberRoleSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_TEAM),
  TeamController.updateMemberRole,
);

// Remove team member
router.delete(
  "/:membershipId",
  validateRequest({
    params: TeamValidation.membershipParamsSchema,
  }),
  authorizeBusiness(BusinessPermission.MANAGE_TEAM),
  TeamController.removeMember,
);

// Separate invitation acceptance router
const invitationRouter = Router();

invitationRouter.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

invitationRouter.post(
  "/accept",
  authenticate,
  validateRequest({
    body: TeamValidation.acceptInvitationSchema,
  }),
  TeamController.acceptInvitation,
);

export const TeamRoutes = router;
export const InvitationRoutes = invitationRouter;
