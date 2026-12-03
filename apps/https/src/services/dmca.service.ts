import prisma from "@repo/db/client";

export const dmcaService = {
  /**
   * Submit a new DMCA takedown report (public — no auth required).
   */
  async submitReport(data: {
    reportType: string;
    reporterName: string;
    reporterEmail: string;
    reporterRelation: string;
    productUrl: string;
    originalWorkUrl?: string;
    description: string;
    swornStatement: boolean;
    goodFaithStatement: boolean;
    signature: string;
  }) {
    const report = await prisma.dmcaReport.create({
      data: {
        reportType: data.reportType,
        reporterName: data.reporterName,
        reporterEmail: data.reporterEmail,
        reporterRelation: data.reporterRelation,
        productUrl: data.productUrl,
        originalWorkUrl: data.originalWorkUrl || null,
        description: data.description,
        swornStatement: data.swornStatement,
        goodFaithStatement: data.goodFaithStatement,
        signature: data.signature,
        status: "pending",
      },
    });

    return report;
  },

  /**
   * Get all DMCA reports (admin only).
   */
  async getAllReports(options?: { status?: string }) {
    const where: any = {};
    if (options?.status && options.status !== "all") {
      where.status = options.status;
    }

    const reports = await prisma.dmcaReport.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return reports;
  },

  /**
   * Update DMCA report status (admin only).
   */
  async updateReportStatus(
    reportId: string,
    data: { status: string; adminNotes?: string }
  ) {
    if (!["pending", "reviewing", "upheld", "rejected"].includes(data.status)) {
      throw new Error(`Invalid status: ${data.status}`);
    }

    const updated = await prisma.dmcaReport.update({
      where: { id: reportId },
      data: {
        status: data.status,
        adminNotes: data.adminNotes ?? undefined,
        resolvedAt:
          data.status === "upheld" || data.status === "rejected"
            ? new Date()
            : undefined,
      },
    });

    return updated;
  },

  /**
   * Get DMCA report count by status (for admin stats).
   */
  async getReportCounts() {
    const [total, pending, reviewing, upheld, rejected] = await Promise.all([
      prisma.dmcaReport.count(),
      prisma.dmcaReport.count({ where: { status: "pending" } }),
      prisma.dmcaReport.count({ where: { status: "reviewing" } }),
      prisma.dmcaReport.count({ where: { status: "upheld" } }),
      prisma.dmcaReport.count({ where: { status: "rejected" } }),
    ]);

    return { total, pending, reviewing, upheld, rejected };
  },
};
