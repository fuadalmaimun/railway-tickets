import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { createRouteHandler, setFareHandler } from "./fare.controller.js";
export const routeAdminRouter = Router();
routeAdminRouter.use(requireAuth, requireRole("admin"));
routeAdminRouter.post("/", createRouteHandler);
routeAdminRouter.put("/:id/fare", setFareHandler);
