import type { Request, Response } from "express";
import { dmcaService } from "../services/dmca.service.js";
import { sendSuccess, sendError } from "../utils/response.js";

const getParamId = (req: Request): string =>
  (Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!) || "";

export const dmcaController = {
  /**
   * POST /api/dmca/report — Public endpoint, no auth required.
   */
  submitReport: async (req: Request, res: Response) => {
    try {
      const {
        reportType,
        reporterName,
        reporterEmail,
        reporterRelation,
        productUrl,
        originalWorkUrl,
        description,
        swornStatement,
        goodFaithStatement,
        signature,
      } = req.body;

      if (
        !reporterName ||
        !reporterEmail ||
        !reporterRelation ||
        !productUrl ||
        !description ||
        !signature
      ) {
        sendError(res, "Missing required fields", 400);
        return;
      }

      if (!swornStatement || !goodFaithStatement) {
        sendError(res, "Legal declarations must be accepted", 400);
        return;
      }

      const report = await dmcaService.submitReport({
        reportType: reportType || "dmca",
        reporterName,
        reporterEmail,
        reporterRelation,
        productUrl,
        originalWorkUrl,
        description,
        swornStatement: Boolean(swornStatement),
        goodFaithStatement: Boolean(goodFaithStatement),
        signature,
      });

      sendSuccess(res, "DMCA report submitted successfully", {
        id: report.id,
        status: report.status,
        createdAt: report.createdAt,
      }, 201);
    } catch (err: any) {
      sendError(res, err.message || "Failed to submit report", 500);
    }
  },

  /**
   * GET /api/admin/dmca — Admin only.
   */
  getReports: async (req: Request, res: Response) => {
    try {
      const { status } = req.query;
      const reports = await dmcaService.getAllReports({
        status: typeof status === "string" ? status : undefined,
      });
      sendSuccess(res, "DMCA reports fetched", reports);
    } catch (err: any) {
      sendError(res, err.message || "Failed to fetch reports", 500);
    }
  },

  /**
   * PATCH /api/admin/dmca/:id — Admin only.
   */
  updateReport: async (req: Request, res: Response) => {
    try {
      const id = getParamId(req);
      const { status, adminNotes } = req.body;
      if (!status) {
        sendError(res, "Status is required", 400);
        return;
      }
      const updated = await dmcaService.updateReportStatus(id, {
        status,
        adminNotes,
      });
      sendSuccess(res, "DMCA report updated", updated);
    } catch (err: any) {
      sendError(res, err.message || "Failed to update report", 400);
    }
  },

  /**
   * GET /api/admin/dmca/counts — Admin only.
   */
  getReportCounts: async (_req: Request, res: Response) => {
    try {
      const counts = await dmcaService.getReportCounts();
      sendSuccess(res, "DMCA report counts", counts);
    } catch (err: any) {
      sendError(res, err.message || "Failed to fetch report counts", 500);
    }
  },
};
