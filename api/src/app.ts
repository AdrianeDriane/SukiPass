import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { config } from "./config";
import { HttpError } from "./http-error";
import { authRoutes } from "./routes/auth";
import { ownerBusinessRoutes } from "./routes/owner-business";
import { businessPageRoutes } from "./routes/business-page";
import { counterRoutes } from "./routes/counter";
import { dashboardRoutes } from "./routes/dashboard";
import { memberRoutes } from "./routes/members";
import { onboardingRoutes } from "./routes/onboarding";
import { walletRoutes } from "./routes/wallet";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/uploads", express.static(config.uploadsDir));

  app.use(authRoutes);
  app.use(ownerBusinessRoutes);
  app.use(onboardingRoutes);
  app.use(businessPageRoutes);
  app.use(memberRoutes);
  app.use(walletRoutes);
  app.use(counterRoutes);
  app.use(dashboardRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message, ...(err.issues && { issues: err.issues }) });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  };
  app.use(onError);

  return app;
}
