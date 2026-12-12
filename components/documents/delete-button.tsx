"use client";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";

/** Two-step delete (no browser pop-up): first click asks, second click deletes the record and the stored file. */
export function DeleteDocumentButton({ id, onDeleted, size = "sm" }: { id: string; onDeleted: () => void; size?: "sm" | "default" }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirming)
    return (
      <Button variant="ghost" size={size} onClick={() => setConfirming(true)} aria-label="Delete document">
        <Trash2 /> <span className="sr-only sm:not-sr-only">Delete</span>
      </Button>
    );
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted-foreground">Delete file, analyses and chat?</span>
      <Button
        variant="destructive"
        size="sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await api.deleteDocument(id);
            onDeleted();
          } catch (e) {
            setError(errorMessage(e));
            setBusy(false);
          }
        }}
      >
        {busy ? "Deleting…" : "Yes, delete"}
      </Button>
      <Button variant="outline" size="sm" onClick={() => setConfirming(false)} disabled={busy}>
        Cancel
      </Button>
      {error && <span className="text-red-700">{error}</span>}
    </span>
  );
}
