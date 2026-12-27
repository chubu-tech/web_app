import { Icons, IconSize } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** The inline error / success line shared by the sign-in, code and reset-password forms. */
export function FormNote({
  kind,
  children,
}: {
  kind: "error" | "success";
  children: React.ReactNode;
}) {
  const Icon = kind === "error" ? Icons.error : Icons.info;
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "text-body-sm p-md gap-sm flex items-start rounded-sm",
        kind === "error"
          ? "bg-error-soft text-error-text"
          : "bg-success-soft text-success-text",
      )}
    >
      <Icon
        className="mt-0.5 shrink-0"
        style={{ width: IconSize.xs, height: IconSize.xs }}
        aria-hidden
      />
      {children}
    </p>
  );
}
