import Image from "next/image";
import { cn } from "@/lib/utils";

type DefaultAvatarProps = {
  name?: string;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "person" | "publication";
};

const sizes = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-10 w-10 text-[13px]",
  lg: "h-12 w-12 text-[15px]",
  xl: "h-28 w-28 text-[30px]",
};

export function DefaultAvatar({
  name = "CoreEvolve",
  src,
  size = "md",
  variant = "person",
}: DefaultAvatarProps) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E6E6E6] font-serif font-bold",
        sizes[size],
        variant === "publication"
          ? "bg-[#F2F2F2] text-[#242424]"
          : "bg-[#F7F4EC] text-[#242424]",
      )}
      aria-hidden="true"
    >
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes={size === "xl" ? "112px" : size === "lg" ? "48px" : size === "md" ? "40px" : "28px"}
          className="object-cover"
        />
      ) : (
        initials || "CE"
      )}
    </span>
  );
}
