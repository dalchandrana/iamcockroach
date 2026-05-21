import { Suspense } from "react";
import SubmitForm from "./SubmitForm";

export default function SubmitPage() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading...</div>}>
      <SubmitForm />
    </Suspense>
  );
}
