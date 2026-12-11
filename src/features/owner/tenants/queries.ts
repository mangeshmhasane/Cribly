import "server-only";

import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import { getTenantFeatureAccess } from "./access";
import { decimalToNumber, getCurrentRentPeriod, getTenantRentStatus } from "./rent-period";

export type OwnerTenantData = NonNullable<Awaited<ReturnType<typeof getOwnerTenantsData>>>;
export type OwnerTenantListItem = OwnerTenantData["tenants"][number];

export async function getOwnerTenantsData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const now = new Date();
  const tenantAccess = getTenantFeatureAccess(owner, now);

  if (!tenantAccess.enabled) {
    return {
      owner,
      tenantAccess,
      properties: [],
      tenants: [],
      stats: {
        total: 0,
        active: 0,
        notice: 0,
        dueSoon: 0,
        overdue: 0,
        monthlyRent: 0,
      },
    };
  }

  const [properties, tenants] = await Promise.all([
    db.property.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: [
        {
          status: "asc",
        },
        {
          title: "asc",
        },
      ],
      select: {
        id: true,
        title: true,
        locality: true,
        city: true,
        status: true,
      },
    }),
    db.tenant.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: [
        {
          status: "asc",
        },
        {
          updatedAt: "desc",
        },
      ],
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        gender: true,
        occupation: true,
        emergencyContactName: true,
        emergencyContactPhone: true,
        roomLabel: true,
        sharingType: true,
        rentAmount: true,
        depositAmount: true,
        rentCycleDay: true,
        moveInDate: true,
        noticeDate: true,
        moveOutDate: true,
        status: true,
        kycStatus: true,
        notes: true,
        property: {
          select: {
            id: true,
            title: true,
            locality: true,
            city: true,
          },
        },
        lead: {
          select: {
            id: true,
            status: true,
          },
        },
        rentPayments: {
          orderBy: {
            periodStart: "desc",
          },
          take: 6,
          select: {
            id: true,
            periodStart: true,
            periodEnd: true,
            dueDate: true,
            rentAmount: true,
            paidAmount: true,
            status: true,
            paidAt: true,
            paymentMode: true,
            paymentReference: true,
          },
        },
        documents: {
          orderBy: {
            updatedAt: "desc",
          },
          take: 1,
          select: {
            id: true,
            documentType: true,
            status: true,
            fileName: true,
            rejectionReason: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    }),
  ]);

  const mappedTenants = tenants.map((tenant) => {
    const currentPeriod = getCurrentRentPeriod(now, tenant.rentCycleDay);
    const currentPayment =
      tenant.rentPayments.find(
        (payment) => payment.periodStart.getTime() === currentPeriod.periodStart.getTime(),
      ) ?? null;
    const rentStatus = getTenantRentStatus({
      status: currentPayment?.status,
      dueDate: currentPayment?.dueDate ?? currentPeriod.dueDate,
      paidAt: currentPayment?.paidAt,
      now,
    });

    return {
      id: tenant.id,
      name: tenant.name,
      phone: tenant.phone,
      email: tenant.email,
      gender: tenant.gender,
      occupation: tenant.occupation,
      emergencyContactName: tenant.emergencyContactName,
      emergencyContactPhone: tenant.emergencyContactPhone,
      roomLabel: tenant.roomLabel,
      sharingType: tenant.sharingType,
      rentCycleDay: tenant.rentCycleDay,
      moveInDate: tenant.moveInDate,
      noticeDate: tenant.noticeDate,
      moveOutDate: tenant.moveOutDate,
      status: tenant.status,
      kycStatus: tenant.kycStatus,
      notes: tenant.notes,
      property: tenant.property,
      lead: tenant.lead,
      rentAmountNumber: decimalToNumber(tenant.rentAmount) ?? 0,
      depositAmountNumber: decimalToNumber(tenant.depositAmount),
      currentPeriod,
      currentPayment: currentPayment
        ? {
            id: currentPayment.id,
            periodStart: currentPayment.periodStart,
            periodEnd: currentPayment.periodEnd,
            dueDate: currentPayment.dueDate,
            status: currentPayment.status,
            paidAt: currentPayment.paidAt,
            paymentMode: currentPayment.paymentMode,
            paymentReference: currentPayment.paymentReference,
            rentAmountNumber: decimalToNumber(currentPayment.rentAmount) ?? 0,
            paidAmountNumber: decimalToNumber(currentPayment.paidAmount),
          }
        : null,
      rentPayments: tenant.rentPayments.map((payment) => ({
        id: payment.id,
        periodStart: payment.periodStart,
        periodEnd: payment.periodEnd,
        dueDate: payment.dueDate,
        status: payment.status,
        paidAt: payment.paidAt,
        paymentMode: payment.paymentMode,
        paymentReference: payment.paymentReference,
        rentAmountNumber: decimalToNumber(payment.rentAmount) ?? 0,
        paidAmountNumber: decimalToNumber(payment.paidAmount),
      })),
      documents: tenant.documents.map((document) => ({
        id: document.id,
        documentType: document.documentType,
        status: document.status,
        fileName: document.fileName,
        rejectionReason: document.rejectionReason,
        createdAt: document.createdAt,
        updatedAt: document.updatedAt,
      })),
      rentStatus,
    };
  });

  const activeTenants = mappedTenants.filter((tenant) => tenant.status === "ACTIVE");
  const noticeTenants = mappedTenants.filter((tenant) => tenant.status === "NOTICE_PERIOD");
  const overdueTenants = mappedTenants.filter((tenant) => tenant.rentStatus.tone === "rose");
  const dueSoonTenants = mappedTenants.filter((tenant) => tenant.rentStatus.tone === "amber");
  const monthlyRent = activeTenants.reduce((sum, tenant) => sum + tenant.rentAmountNumber, 0);

  return {
    owner,
    tenantAccess,
    properties,
    tenants: mappedTenants,
    stats: {
      total: mappedTenants.length,
      active: activeTenants.length,
      notice: noticeTenants.length,
      dueSoon: dueSoonTenants.length,
      overdue: overdueTenants.length,
      monthlyRent,
    },
  };
}
