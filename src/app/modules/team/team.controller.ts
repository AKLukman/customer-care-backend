import status from "http-status";

import type { Request } from "express";

import catchAsync from "../../shared/catchAsync.js";
import sendResponse from "../../shared/sendResponse.js";
import AppError from "../../errors/AppError.js";

import { TeamService } from "./team.service.js";
import { TeamUtils } from "./team.utils.js";

import type {
  InviteMemberInput,
  AcceptInvitationInput,
  UpdateMemberRoleInput,
  MembershipParams,
  InvitationParams,
  TeamPagination,
} from "./team.validation.js";

const requireBusiness = (req: Request) => {
  if (!req.business) {
    throw new AppError(status.FORBIDDEN, "Business access is required");
  }

  return req.business;
};

const getTeamMembers = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const query = res.locals.validated.query as TeamPagination;

  const result = await TeamService.getTeamMembers(context, query);

  sendResponse(res, {
    statusCode: status.OK,
    message: "Team members retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const inviteMember = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const result = await TeamService.inviteMember(
    context,
    req.body as InviteMemberInput,
    TeamUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.CREATED,
    message: "Invitation created successfully",
    data: result,
  });
});

const getInvitations = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const query = res.locals.validated.query as TeamPagination;

  const result = await TeamService.getInvitations(context, query);

  sendResponse(res, {
    statusCode: status.OK,
    message: "Invitations retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const acceptInvitation = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new AppError(status.UNAUTHORIZED, "Authentication required");
  }

  const { token } = req.body as AcceptInvitationInput;

  const result = await TeamService.acceptInvitation(
    req.user.id,
    token,
    TeamUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Invitation accepted successfully",
    data: result,
  });
});

const revokeInvitation = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const { invitationId } = res.locals.validated.params as InvitationParams;

  const result = await TeamService.revokeInvitation(
    context,
    invitationId,
    TeamUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Invitation revoked successfully",
    data: result,
  });
});

const updateMemberRole = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const { membershipId } = res.locals.validated.params as MembershipParams;

  const result = await TeamService.updateMemberRole(
    context,
    membershipId,
    req.body as UpdateMemberRoleInput,
    TeamUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Team member role updated successfully",
    data: result,
  });
});

const removeMember = catchAsync(async (req, res) => {
  const context = requireBusiness(req);

  const { membershipId } = res.locals.validated.params as MembershipParams;

  await TeamService.removeMember(
    context,
    membershipId,
    TeamUtils.getRequestMetadata(req),
  );

  sendResponse(res, {
    statusCode: status.OK,
    message: "Team member removed successfully",
  });
});

export const TeamController = {
  getTeamMembers,
  inviteMember,
  getInvitations,
  acceptInvitation,
  revokeInvitation,
  updateMemberRole,
  removeMember,
};
