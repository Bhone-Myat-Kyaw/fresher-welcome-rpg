import { z } from "zod";
import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";


extendZodWithOpenApi(z);

export const buildOpenApiDocument = () => {
  const registry = new OpenAPIRegistry();


  const ErrorEnvelopeSchema = registry.register(
    "ErrorEnvelope",
    z.object({
      ok: z.literal(false),
      error: z.object({
        code: z.string(),
        message: z.string(),
        details: z.unknown().optional(),
      }),
    }),
  );

  const successEnvelope = <T extends z.ZodTypeAny>(dataSchema: T) =>
    z.object({
      ok: z.literal(true),
      data: dataSchema,
    });


  const readinessSchema = successEnvelope(
    z.object({
      status: z.literal("ok"),
      database: z.literal("connected"),
      environment: z.string(),
      timestamp: z.string(),
    }),
  );

  registry.registerPath({
    method: "get",
    path: "/health",
    tags: ["System"],
    summary: "Health check (same as readiness probe)",
    responses: {
      200: {
        description: "Service and database status",
        content: { "application/json": { schema: readinessSchema } },
      },
      503: {
        description: "Database is not reachable",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/health/live",
    tags: ["System"],
    summary: "Liveness probe (no database check)",
    responses: {
      200: {
        description: "Process is alive",
        content: {
          "application/json": {
            schema: successEnvelope(
              z.object({
                status: z.literal("ok"),
                environment: z.string(),
                timestamp: z.string(),
              }),
            ),
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/health/ready",
    tags: ["System"],
    summary: "Readiness probe (checks database connectivity)",
    responses: {
      200: {
        description: "Service and database status",
        content: { "application/json": { schema: readinessSchema } },
      },
      503: {
        description: "Database is not reachable",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });


  registry.registerPath({
    method: "post",
    path: "/api/sessions",
    tags: ["Sessions"],
    summary: "Join an active event as a guest participant",
    request: {
      body: {
        content: {
          "application/json": {
            schema: z.object({
              eventId: z.string().uuid(),
              displayName: z.string().min(1).max(30),
              admissionId: z.string().min(1).max(50).optional(),
              characterPreset: z
                .enum(["student_a", "student_b"])
                .default("student_a"),
            }),
          },
        },
      },
    },
    responses: {
      201: {
        description: "Participant and session created",
        content: {
          "application/json": {
            schema: successEnvelope(
              z.object({
                participant: z.object({
                  id: z.string().uuid(),
                  eventId: z.string().uuid(),
                  displayName: z.string(),
                  admissionId: z.string().nullable(),
                  characterPreset: z.string(),
                  scoreTotal: z.number(),
                }),
                session: z.object({
                  id: z.string().uuid(),
                  lastSeenAt: z.string(),
                  expiresAt: z.string(),
                  heartbeatIntervalMs: z.number(),
                }),
                recoveryToken: z.string(),
              }),
            ),
          },
        },
      },
      403: {
        description: "Event not active",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
      404: {
        description: "Event not found",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
      409: {
        description: "Display name or admission ID conflict",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/sessions/resume",
    tags: ["Sessions"],
    summary: "Resume an existing participant session via recovery token",
    request: {
      body: {
        content: {
          "application/json": {
            schema: z.object({
              participantId: z.string().uuid(),
              recoveryToken: z.string().min(1),
            }),
          },
        },
      },
    },
    responses: {
      201: { description: "Session rotated and restored" },
      401: {
        description: "Invalid recovery token",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/sessions/{sessionId}/heartbeat",
    tags: ["Sessions"],
    summary: "Extend session expiration timestamp",
    request: { params: z.object({ sessionId: z.string().uuid() }) },
    responses: {
      200: { description: "Session renewed" },
      401: {
        description: "Session expired",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });


  registry.registerPath({
    method: "get",
    path: "/api/progression/{sessionId}",
    tags: ["Progression"],
    summary: "Get player score, collected spawn IDs, and inventory",
    request: { params: z.object({ sessionId: z.string().uuid() }) },
    responses: { 200: { description: "Player progression state" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/progression/collect",
    tags: ["Progression"],
    summary: "Collect a NORMAL item spawn once per participant",
    request: {
      body: {
        content: {
          "application/json": {
            schema: z.object({
              sessionId: z.string().uuid(),
              itemSpawnId: z.string().uuid(),
            }),
          },
        },
      },
    },
    responses: {
      201: { description: "Item collected and points awarded" },
      409: {
        description: "Already collected",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });


  registry.registerPath({
    method: "get",
    path: "/api/artifacts/event/{eventId}",
    tags: ["Artifacts"],
    summary: "List event artifacts and derived remaining count",
    request: { params: z.object({ eventId: z.string().uuid() }) },
    responses: { 200: { description: "Event artifact status" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/artifacts/claim",
    tags: ["Artifacts"],
    summary: "Atomically claim a global ARTIFACT spawn",
    request: {
      body: {
        content: {
          "application/json": {
            schema: z.object({
              sessionId: z.string().uuid(),
              itemSpawnId: z.string().uuid(),
            }),
          },
        },
      },
    },
    responses: {
      201: { description: "Artifact claimed globally" },
      409: {
        description: "Artifact already claimed",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });


  registry.registerPath({
    method: "post",
    path: "/api/boss-encounters/enter",
    tags: ["Boss Encounters"],
    summary: "Enter a boss encounter and consume current inventory once",
    request: {
      body: {
        content: {
          "application/json": {
            schema: z.object({
              sessionId: z.string().uuid(),
              bossId: z.string().uuid(),
            }),
          },
        },
      },
    },
    responses: {
      201: { description: "Encounter started" },
      403: {
        description: "Boss entry requirements not met",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });

  for (const action of ["retry", "quit"] as const) {
    registry.registerPath({
      method: "post",
      path: `/api/boss-encounters/{encounterId}/${action}`,
      tags: ["Boss Encounters"],
      summary: `Submit boss encounter ${action}`,
      request: {
        params: z.object({ encounterId: z.string().uuid() }),
        body: {
          content: {
            "application/json": {
              schema: z.object({ sessionId: z.string().uuid() }),
            },
          },
        },
      },
      responses: { 200: { description: `Boss encounter ${action} recorded` } },
    });
  }

  registry.registerPath({
    method: "post",
    path: "/api/boss-encounters/{encounterId}/win",
    tags: ["Boss Encounters"],
    summary:
      "Submit boss encounter win with server-authoritative attempt score",
    request: {
      params: z.object({ encounterId: z.string().uuid() }),
      body: {
        content: {
          "application/json": {
            schema: z.object({
              sessionId: z.string().uuid(),
              attemptScore: z.number().int().min(0).max(1_000_000),
            }),
          },
        },
      },
    },
    responses: {
      200: {
        description:
          "Boss encounter won; returns rewardPointsAwarded, attemptScoreAwarded, pointsAwarded, and scoreTotal",
      },
    },
  });


  registry.registerPath({
    method: "get",
    path: "/api/leaderboard/event/{eventId}",
    tags: ["Leaderboard"],
    summary: "Fetch active players ranked by score",
    request: {
      params: z.object({ eventId: z.string().uuid() }),
      query: z.object({
        limit: z.coerce.number().int().min(1).max(100).optional(),
      }),
    },
    responses: { 200: { description: "Active leaderboard entries" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/world-events/stream/{eventId}",
    tags: ["World Events (SSE)"],
    summary: "Subscribe to live Server-Sent Events (ARTIFACT_CLAIMED)",
    request: { params: z.object({ eventId: z.string().uuid() }) },
    responses: { 200: { description: "text/event-stream connection opened" } },
  });


  registry.registerPath({
    method: "get",
    path: "/api/spawns/event/{eventId}",
    tags: ["Spawns"],
    summary:
      "List active map spawn coordinates and proximity hints (anti-spoiler)",
    request: {
      params: z.object({ eventId: z.string().uuid() }),
      query: z.object({ mapKey: z.string().min(1).optional() }),
    },
    responses: {
      200: { description: "Active spawns for the event/map" },
      400: {
        description: "Validation error",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
      404: {
        description: "Event not found",
        content: { "application/json": { schema: ErrorEnvelopeSchema } },
      },
    },
  });

  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.3",
    info: {
      title: "Freshers Welcome Campus RPG API",
      version: "1.0.0",
      description:
        "Backend API for guest sessions, item progression, global artifacts, boss encounters, and live leaderboards.",
    },
    servers: [
      { url: "http://localhost:4000", description: "Local Development" },
    ],
  });
};
