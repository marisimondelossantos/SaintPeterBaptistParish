import type { Metadata } from "next";
import { DocumentShell } from "@/components/layout/document-shell";
import { NotFoundCard } from "@/components/layout/not-found-card";

export const metadata: Metadata = {
  title: "Page Not Found — St. Peter Baptist Parish",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <DocumentShell lang="en">
      <NotFoundCard fullViewport />
    </DocumentShell>
  );
}
