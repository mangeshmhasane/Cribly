import { getDefaultLegalPolicy } from "@/features/legal/policy-defaults";
import { getPublishedLegalPolicy } from "@/features/legal/queries";
import { LegalDocumentPage } from "./legal-document-page";

export async function PublishedPolicyPage({ slug }: { slug: string }) {
  const publishedPolicy = await getPublishedLegalPolicy(slug);
  const fallbackPolicy = getDefaultLegalPolicy(slug);

  const policy = publishedPolicy ?? fallbackPolicy;

  if (!policy) {
    return null;
  }

  return (
    <LegalDocumentPage
      title={policy.title}
      description={policy.description}
      content={policy.content}
      updatedAt={"updatedAt" in policy ? policy.updatedAt : null}
    />
  );
}
