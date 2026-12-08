import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.ts";
import { createRouteHandler, setFareHandler } from "./fare.controller.ts";

export const routeAdminRouter = Router();

routeAdminRouter.use(requireAuth, requireRole("admin"));

routeAdminRouter.post("/", createRouteHandler);
routeAdminRouter.put("/:id/fare", setFareHandler);
