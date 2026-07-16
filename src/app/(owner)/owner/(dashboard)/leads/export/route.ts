import { NextResponse } from "next/server";
import { formatDate } from "@/lib/format";
import { getOwnerLeadsForExport } from "@/features/owner/leads/queries";
import {
  leadTypeLabels,
  ownerLeadStatusLabels,
  sharingTypeLabels,
} from "@/features/owner/leads/lead-status";
import {
  parseOwnerLeadFilters,
  type OwnerLeadSearchParamsInput,
} from "@/features/owner/leads/search-params";

function csvCell(value: unknown) {
  if (value === null || value === undefined) {
    return "";
  }

  const text = value instanceof Date ? formatDate(value) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function getStatusLabel(status: string) {
  return ownerLeadStatusLabels[status as keyof typeof ownerLeadStatusLabels] ?? status;
}

function getSharingLabel(sharingType: string | null) {
  if (!sharingType) {
    return "";
  }

  return sharingTypeLabels[sharingType] ?? sharingType;
}

function searchParamsToInput(searchParams: URLSearchParams): OwnerLeadSearchParamsInput {
  return {
    q: searchParams.get("q") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    type: searchParams.get("type") ?? undefined,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const filters = parseOwnerLeadFilters(searchParamsToInput(url.searchParams));
  const leads = await getOwnerLeadsForExport(filters);

  if (!leads) {
    return new NextResponse("Lead export is not enabled for this owner package.", {
      status: 403,
    });
  }

  const header = [
    "Lead ID",
    "Name",
    "Phone",
    "Email",
    "Type",
    "Status",
    "Property",
    "Locality",
    "City",
    "Preferred Locality",
    "Budget Min",
    "Budget Max",
    "Gender",
    "Sharing",
    "Move In",
    "Message",
    "Created",
    "Updated",
  ];

  const rows = leads.map((lead) => [
    lead.id,
    lead.name,
    lead.phone,
    lead.email,
    leadTypeLabels[lead.type] ?? lead.type,
    getStatusLabel(lead.status),
    lead.property?.title,
    lead.property?.locality,
    lead.property?.city,
    lead.preferredLocality,
    lead.budgetMinNumber,
    lead.budgetMaxNumber,
    lead.gender,
    getSharingLabel(lead.sharingType),
    lead.moveInDate,
    lead.message,
    lead.createdAt,
    lead.updatedAt,
  ]);

  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const filename = `cribly-owner-leads-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
