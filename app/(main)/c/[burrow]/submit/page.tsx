import { redirect } from "next/navigation";

interface SubmitBurrowPageProps {
  params: Promise<{ burrow: string }>;
}

export default async function SubmitBurrowPage({ params }: SubmitBurrowPageProps) {
  const { burrow } = await params;
  redirect(`/submit?burrow=${burrow}`);
}
