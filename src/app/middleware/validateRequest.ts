import type { RequestHandler } from "express";
import type { ZodType } from "zod";

interface RequestSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

const validateRequest = (schemas: RequestSchemas): RequestHandler => {
  return async (req, res, next) => {
    try {
      const validated: Record<string, unknown> = {};

      if (schemas.body) {
        validated.body = await schemas.body.parseAsync(req.body);

        req.body = validated.body;
      }

      if (schemas.query) {
        validated.query = await schemas.query.parseAsync(req.query);
      }

      if (schemas.params) {
        validated.params = await schemas.params.parseAsync(req.params);
      }

      res.locals.validated = validated;

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default validateRequest;
