"use client";
import { Button } from "@/components/ui/button";
export default function PublicError({ reset }: { reset: () => void }) {
  return (
    <main
      id="publication-content"
      className="publication-container publication-error"
    >
      <h1>A brief interruption.</h1>
      <p>
        This page is temporarily unavailable. Your next read can wait a moment.
      </p>
      <Button className="publication-primary" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
