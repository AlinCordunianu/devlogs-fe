import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={
        status === "PUBLISHED" || status === "Active"
          ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
          : "text-muted-foreground"
      }
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status.replaceAll("_", " ")}
    </Badge>
  );
}
