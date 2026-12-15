import type { AuthenticatedUser } from "../app/modules/auth/auth.interface.js";

import type { BusinessContext } from "../app/modules/business/business.interface.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      business?: BusinessContext;
    }
  }
}

export {};
