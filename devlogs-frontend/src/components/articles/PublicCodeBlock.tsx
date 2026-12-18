"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function PublicCodeBlock({
  code,
  language,
  html,
}: {
  code: string;
  language: string;
  html: string | null;
}) {
  const [message, setMessage] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setMessage("Copied");
    } catch {
      setMessage("Copy unavailable. Select the code to copy it.");
    }
  };
  return (
    <div className="public-code">
      <div className="public-code-header">
        <span>{language}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Copy code"
          onClick={() => void copy()}
        >
          {message === "Copied" ? "Copied" : "Copy code"}
        </Button>
      </div>
      <pre tabIndex={0} aria-label={`${language} code`}>
        {html ? (
          <code dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <code>{code}</code>
        )}
      </pre>
      <span role="status" className="sr-only">
        {message}
      </span>
    </div>
  );
}
