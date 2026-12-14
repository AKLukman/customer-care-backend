import { describe, it, expect } from "vitest";
import request from "supertest";
import status from "http-status";

import app from "../src/app.js";

describe("Application foundation", () => {
  describe("GET /api/v1/health", () => {
    it("should return a healthy response", async () => {
      const response = await request(app).get("/api/v1/health");

      expect(response.status).toBe(status.OK);

      expect(response.body).toMatchObject({
        success: true,
        message: "Server is running",
        data: {
          status: "healthy",
        },
      });

      expect(response.body.data.timestamp).toBeDefined();
    });
  });

  describe("Unknown endpoints", () => {
    it("should return a 404 response", async () => {
      const response = await request(app).get("/api/v1/unknown");

      expect(response.status).toBe(status.NOT_FOUND);

      expect(response.body).toEqual({
        success: false,
        message: "API endpoint not found",
      });
    });
  });

  describe("Invalid JSON", () => {
    it("should return a 400 response", async () => {
      const response = await request(app)
        .post("/api/v1/unknown")
        .set("Content-Type", "application/json")
        .send('{"invalid":');

      expect(response.status).toBe(status.BAD_REQUEST);

      expect(response.body).toEqual({
        success: false,
        message: "Invalid JSON request body",
      });
    });
  });

  describe("Security headers", () => {
    it("should include security headers", async () => {
      const response = await request(app).get("/api/v1/health");

      expect(response.headers["x-content-type-options"]).toBe("nosniff");

      expect(response.headers["x-powered-by"]).toBeUndefined();
    });
  });

  describe("CORS configuration", () => {
    it("should allow the configured frontend", async () => {
      const response = await request(app)
        .get("/api/v1/health")
        .set("Origin", "http://localhost:3000");

      expect(response.headers["access-control-allow-origin"]).toBe(
        "http://localhost:3000",
      );

      expect(response.headers["access-control-allow-credentials"]).toBe("true");
    });
  });
});
