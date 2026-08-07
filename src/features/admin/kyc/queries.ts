import "server-only";
import { db } from "@/server/db";
import { requiredOwnerDocumentTypes } from "@/features/owner/profile/document-labels";

export type AdminKycQueueData = Awaited<ReturnType<typeof getAdminKycQueueData>>;
export type AdminKycOwner = AdminKycQueueData["owners"][number];

export type AdminKycQueueFilters = {
  q?: string;
  status?: "ALL" | "PENDING" | "UNDER_REVIEW" | "VERIFIED" | "REJECTED" | "SUSPENDED";
  documentStatus?: "ALL" | "PENDING" | "APPROVED" | "REJECTED" | "MISSING";
};

function getOwnerName(owner: {
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
  user?: { name: string | null } | null;
}) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? owner.user?.name ?? "Owner";
}

function getRiskScore(owner: {
  verificationStatus: string;
  documents: Array<{ status: string }>;
  _count: { properties: number; leads: number };
}) {
  const pendingDocuments = owner.documents.filter((document) => document.status === "PENDING").length;
  const rejectedDocuments = owner.documents.filter((document) => document.status === "REJECTED").length;
  let score = 20 + pendingDocuments * 12 + rejectedDocuments * 22;

  if (owner.verificationStatus === "SUSPENDED") {
    score += 35;
  }

  if (owner.verificationStatus === "REJECTED") {
    score += 25;
  }

  if (owner._count.properties > 10 && pendingDocuments > 0) {
    score += 10;
  }

  if (owner._count.leads > 20 && owner.verificationStatus !== "VERIFIED") {
    score += 8;
  }

  return Math.min(score, 100);
}

export async function getAdminKycQueueData(
  selectedOwnerId?: string,
  filters: AdminKycQueueFilters = {},
) {
  const [
    totalOwners,
    pendingOwners,
    underReviewOwners,
    verifiedOwners,
    suspendedOwners,
    pendingDocuments,
    rejectedDocuments,
    owners,
  ] = await Promise.all([
    db.ownerProfile.count(),
    db.ownerProfile.count({ where: { verificationStatus: "PENDING" } }),
    db.ownerProfile.count({ where: { verificationStatus: "UNDER_REVIEW" } }),
    db.ownerProfile.count({ where: { verificationStatus: "VERIFIED" } }),
    db.ownerProfile.count({ where: { verificationStatus: "SUSPENDED" } }),
    db.ownerDocument.count({ where: { status: "PENDING" } }),
    db.ownerDocument.count({ where: { status: "REJECTED" } }),
    db.ownerProfile.findMany({
      orderBy: [
        {
          verificationStatus: "asc",
        },
        {
          updatedAt: "desc",
        },
      ],
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        verificationStatus: true,
        plan: true,
        propertyLimit: true,
        whatsappLeadAccess: true,
        leadExportAccess: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
            status: true,
          },
        },
        documents: {
          orderBy: {
            createdAt: "asc",
          },
          select: {
            id: true,
            documentType: true,
            status: true,
            fileUrl: true,
            fileName: true,
            rejectionReason: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        packageRequests: {
          orderBy: {
            createdAt: "desc",
          },
          take: 2,
          select: {
            id: true,
            requestedPlan: true,
            currentPlan: true,
            status: true,
            message: true,
            adminNote: true,
            createdAt: true,
            reviewedAt: true,
          },
        },
        _count: {
          select: {
            properties: true,
            leads: true,
            documents: true,
          },
        },
      },
    }),
  ]);

  const mappedOwners = owners.map((owner) => {
    const approvedDocuments = owner.documents.filter((document) => document.status === "APPROVED").length;
    const pendingDocumentCount = owner.documents.filter((document) => document.status === "PENDING").length;
    const rejectedDocumentCount = owner.documents.filter((document) => document.status === "REJECTED").length;
    const latestByType = new Map<string, (typeof owner.documents)[number]>();

    for (const document of owner.documents) {
      const current = latestByType.get(document.documentType);

      if (!current || document.updatedAt > current.updatedAt) {
        latestByType.set(document.documentType, document);
      }
    }

    const approvedRequiredDocuments = requiredOwnerDocumentTypes.filter(
      (type) => latestByType.get(type)?.status === "APPROVED",
    ).length;
    const missingRequiredDocumentTypes = requiredOwnerDocumentTypes.filter(
      (type) => !latestByType.has(type),
    );
    const completion = Math.round(
      (approvedRequiredDocuments / requiredOwnerDocumentTypes.length) * 100,
    );

    return {
      ...owner,
      ownerName: getOwnerName(owner),
      approvedDocuments,
      approvedRequiredDocuments,
      requiredDocumentCount: requiredOwnerDocumentTypes.length,
      missingRequiredDocumentTypes,
      pendingDocumentCount,
      rejectedDocumentCount,
      completion,
      riskScore: getRiskScore(owner),
    };
  });

  const query = filters.q?.trim().toLowerCase();
  const status = filters.status && filters.status !== "ALL" ? filters.status : null;
  const documentStatus =
    filters.documentStatus && filters.documentStatus !== "ALL" ? filters.documentStatus : null;
  const filteredOwners = mappedOwners.filter((owner) => {
    if (status && owner.verificationStatus !== status) {
      return false;
    }

    if (documentStatus === "MISSING" && owner.missingRequiredDocumentTypes.length === 0) {
      return false;
    }

    if (
      documentStatus &&
      documentStatus !== "MISSING" &&
      !owner.documents.some((document) => document.status === documentStatus)
    ) {
      return false;
    }

    if (!query) {
      return true;
    }

    const searchable = [
      owner.ownerName,
      owner.contactName,
      owner.contactPhone,
      owner.contactEmail,
      owner.user.name,
      owner.user.email,
      owner.user.phone,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchable.includes(query);
  });

  const selectedOwner =
    filteredOwners.find((owner) => owner.id === selectedOwnerId) ?? filteredOwners[0] ?? null;

  const selectedOwnerAuditLogs = selectedOwner
    ? await db.auditLog.findMany({
        where: {
          OR: [
            {
              entityType: "OwnerProfile",
              entityId: selectedOwner.id,
            },
            {
              entityType: "OwnerDocument",
              metadata: {
                path: ["ownerId"],
                equals: selectedOwner.id,
              },
            },
          ],
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 8,
        select: {
          id: true,
          action: true,
          entityType: true,
          createdAt: true,
          adminUser: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      })
    : [];

  return {
    stats: {
      totalOwners,
      pendingOwners,
      underReviewOwners,
      verifiedOwners,
      suspendedOwners,
      pendingDocuments,
      rejectedDocuments,
    },
    owners: filteredOwners,
    allOwnerCount: mappedOwners.length,
    selectedOwner,
    selectedOwnerAuditLogs,
  };
}
