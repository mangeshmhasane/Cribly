import { formatDate } from "@/lib/format";
import { deleteOwnerDocument } from "../actions";
import type { OwnerDocumentItem } from "../queries";
import { ownerDocumentStatusLabels, ownerDocumentTypeLabels } from "../document-labels";

type OwnerDocumentListProps = {
  documents: OwnerDocumentItem[];
};

function getStatusClass(status: string) {
  if (status === "APPROVED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "REJECTED") {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-amber-50 text-amber-700";
}

export function OwnerDocumentList({ documents }: OwnerDocumentListProps) {
  return (
    <section className="grid gap-4 rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Uploaded documents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track admin review status for your verification documents.
          </p>
        </div>
        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-semibold">
          {documents.length}
        </span>
      </div>

      {documents.length > 0 ? (
        <div className="overflow-hidden rounded-md border">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Document</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Uploaded</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((document) => (
                <tr key={document.id} className="border-t">
                  <td className="px-4 py-3">
                    <p className="font-medium">
                      {ownerDocumentTypeLabels[document.documentType] ?? document.documentType}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {document.fileName ?? "Uploaded document"}
                    </p>
                    {document.rejectionReason ? (
                      <p className="mt-2 text-xs text-destructive">
                        {document.rejectionReason}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-semibold ${getStatusClass(
                        document.status,
                      )}`}
                    >
                      {ownerDocumentStatusLabels[document.status] ?? document.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{formatDate(document.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <a
                        href={`/owner/profile/documents/${document.id}/open`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
                      >
                        Open
                      </a>
                      {document.status !== "APPROVED" ? (
                        <form action={deleteOwnerDocument}>
                          <input type="hidden" name="documentId" value={document.id} />
                          <button
                            type="submit"
                            className="inline-flex h-9 items-center rounded-md border border-rose-200 px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
          No documents uploaded yet.
        </p>
      )}
    </section>
  );
}
