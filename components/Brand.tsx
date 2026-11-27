export function BrandLogo({ size = "md" }: { size?: "sm" | "md" }) {
  const logoSize = size === "sm" ? "h-8 w-8 rounded-[10px]" : "h-10 w-10 rounded-xl";
  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const textSize = size === "sm" ? "text-base" : "text-xl";

  return (
    <div className={`flex items-center gap-3 font-extrabold tracking-tight ${textSize}`}>
      <div className={`cb-logo grid place-items-center ${logoSize}`}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          className={iconSize}
        >
          <path d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <span className={size === "sm" ? "text-white" : "text-ink"}>ClearBill</span>
    </div>
  );
}
