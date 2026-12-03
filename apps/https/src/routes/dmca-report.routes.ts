import { Router, type Router as ExpressRouter } from "express";
import { requireAuth, requireRole } from "../middleware/index.js";
import { dmcaController } from "../controllers/dmca.controller.js";

const router: ExpressRouter = Router();

// ─── Public (no auth) — anyone can submit a DMCA report ──────────
router.post("/report", dmcaController.submitReport);

// ─── Admin only — manage reports ─────────────────────────────────
router.get("/", requireAuth, requireRole("admin"), dmcaController.getReports);
router.get("/counts", requireAuth, requireRole("admin"), dmcaController.getReportCounts);
router.patch("/:id", requireAuth, requireRole("admin"), dmcaController.updateReport);

export default router;
