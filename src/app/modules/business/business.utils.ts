import { randomBytes } from "node:crypto";
import type { Request } from "express";

import type { BusinessRequestMetadata } from "./business.interface.js";

const generateSlug = (name: string): string => {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");

  return slug.length >= 3 ? slug : "business";
};

const generateUniqueSuffix = (): string => {
  return randomBytes(4).toString("hex");
};

const getRequestMetadata = (req: Request): BusinessRequestMetadata => {
  return {
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent")?.slice(0, 1000) ?? null,
  };
};

export const BusinessUtils = {
  generateSlug,
  generateUniqueSuffix,
  getRequestMetadata,
};
