import type { AuthenticatedUser } from "../app/modules/auth/auth.interface.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
