import { Suspense } from "react";
import { CaseDetailPage } from "@/components/pages/case-detail-page";

async function CaseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CaseDetailPage caseId={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="sam-page">Loading case journal</div>}>
      <CaseDetail params={params} />
    </Suspense>
  );
}
