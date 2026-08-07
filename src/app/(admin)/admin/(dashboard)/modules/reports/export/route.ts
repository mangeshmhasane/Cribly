import { NextResponse } from "next/server";
import { getAdminReportsData } from "@/features/admin/reports/queries";
import { requireCurrentAdminUser } from "@/server/auth/current-admin";

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);

  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  await requireCurrentAdminUser();
  const data = await getAdminReportsData();
  const rows = [
    ["Metric", "Value", "Helper"],
    ["Users", data.stats.users, "Total platform users"],
    ["Owners", data.stats.totalOwners, "Total owner profiles"],
    ["Paid owners", data.stats.paidOwners, "Owners on paid plans"],
    ["Properties", data.stats.totalProperties, "Total properties"],
    ["Approved properties", data.stats.approvedProperties, "Approved public inventory"],
    ["Approval rate", `${data.stats.approvalRate}%`, "Approved properties / total properties"],
    ["Leads", data.stats.totalLeads, "Total leads"],
    ["Converted leads", data.stats.convertedLeads, "Converted leads"],
    ["Lead conversion rate", `${data.stats.leadConversionRate}%`, "Converted leads / total leads"],
    ["MRR estimate", data.stats.monthlyRevenue, "Estimated active owner plan MRR"],
    ["Paid owner adoption", `${data.stats.paidOwnerAdoptionRate}%`, "Paid owners / total owners"],
    ["Renewal risk", `${data.stats.renewalRiskRate}%`, "Expiring or expired paid owners / paid owners"],
  ];
  const localityRows = [
    [],
    ["Top Locality Demand", "Lead Count", "Helper"],
    ...data.leadsByLocality.map((row) => [row.locality, row.count, "Preferred locality from leads"]),
  ];
  const cityRows = [
    [],
    ["Top Cities By Supply", "Property Count", "Helper"],
    ...data.propertiesByCity.map((row) => [row.city, row.count, "Property inventory by city"]),
  ];
  const csv = [...rows, ...localityRows, ...cityRows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
  const filename = `cribly-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
