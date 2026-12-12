"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AnalyzeButton } from "@/components/documents/analyze-button";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { PageHeader } from "@/components/page-header";
import { PrivacyNotice } from "@/components/privacy-notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import type { DocumentDetail } from "@/types/api";

export default function UploadPage() {
  const health = useApi(api.health, []);
  const [doc, setDoc] = useState<DocumentDetail | null>(null);

  return (
    <>
      <PageHeader title="Document Analysis" description="Upload a PDF, DOCX or a photo of a legal document. PDF and DOCX text is read on our server; nothing is sent to the AI until you click Analyze. Photos are sent to the AI to read the text." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <UploadDropzone maxMb={health.data?.max_upload_size_mb} onUploaded={setDoc} />
          {doc && doc.processing_status !== "no_text" && (
            <Card>
              <CardHeader>
                <CardTitle>Next: analyze “{doc.filename}”</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <PrivacyNotice compact />
                <div className="flex flex-wrap items-start gap-3">
                  <AnalyzeButton documentId={doc.id} />
                  <Button asChild variant="outline" size="lg">
                    <Link href={`/documents/${doc.id}`}>
                      View extracted text <ArrowRight />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Works best with</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>Employment, rental, service, freelance and partnership agreements, NDAs, terms and conditions.</p>
              <p>PDFs created from Word or another program (you can select their text), and DOCX files. These give the most reliable results.</p>
              <p>Photos (JPG/PNG, one page per photo) are read by an AI vision model. English OCR is usually good; Urdu Nastaliq OCR is often inaccurate, so always check the extracted text.</p>
              <p>Scanned PDFs have no text layer: photograph or screenshot each page and upload them as images instead.</p>
            </CardContent>
          </Card>
          <PrivacyNotice />
        </div>
      </div>
    </>
  );
}
