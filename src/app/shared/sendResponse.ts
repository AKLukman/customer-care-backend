import type { Response } from "express";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ApiResponse<T> {
  statusCode: number;
  message: string;
  data?: T;
  meta?: PaginationMeta;
}

const sendResponse = <T>(res: Response, response: ApiResponse<T>): void => {
  res.status(response.statusCode).json({
    success: true,
    message: response.message,
    ...(response.meta !== undefined && {
      meta: response.meta,
    }),
    data: response.data ?? null,
  });
};

export default sendResponse;
