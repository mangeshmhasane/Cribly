import {
  supportAttachmentHelpText,
} from "@/features/support/support-attachments";
import {
  supportEmail,
  supportTicketCategories,
  supportTicketCategoryLabels,
  supportTicketPriorities,
  supportTicketPriorityLabels,
} from "@/features/support/support-labels";

type SupportTicketFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  audience: "user" | "owner";
};

export function SupportTicketForm({ action, audience }: SupportTicketFormProps) {
  return (
    <form action={action} className="grid gap-4 rounded-lg border bg-card p-4 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold">Create support ticket</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          For urgent cases, email {supportEmail}. Tickets help CRIBLY track the full conversation.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Category</span>
          <select
            name="category"
            defaultValue={audience === "owner" ? "PROPERTY_LISTING" : "GENERAL"}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            {supportTicketCategories.map((category) => (
              <option key={category} value={category}>
                {supportTicketCategoryLabels[category]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">Priority</span>
          <select
            name="priority"
            defaultValue="MEDIUM"
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            {supportTicketPriorities.map((priority) => (
              <option key={priority} value={priority}>
                {supportTicketPriorityLabels[priority]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">Subject</span>
        <input
          name="subject"
          required
          minLength={5}
          maxLength={140}
          className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
          placeholder="Payment reference not approved, listing rejected, app issue..."
        />
      </label>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">Description</span>
        <textarea
          name="description"
          required
          minLength={15}
          rows={5}
          className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
          placeholder="Explain what happened, ticket/payment/property ID if available, and what help you need."
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Related type</span>
          <input
            name="relatedEntityType"
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Property, Payment, Lead..."
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Related ID</span>
          <input
            name="relatedEntityId"
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Optional ID/reference"
          />
        </label>
      </div>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">Attachments</span>
        <input
          name="attachments"
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,application/pdf"
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <span className="text-xs text-muted-foreground">{supportAttachmentHelpText}</span>
      </label>

      <button
        type="submit"
        className="inline-flex h-10 w-fit items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Create ticket
      </button>
    </form>
  );
}
