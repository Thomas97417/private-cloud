import { httpRouter } from "convex/server";

import { authComponent, createAuth } from "./auth";
import { polar } from "./billing/polar";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);
if (process.env.POLAR_WEBHOOK_SECRET) polar.registerRoutes(http);

export default http;
