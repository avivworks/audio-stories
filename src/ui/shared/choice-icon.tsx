import Image from "next/image";
import type { IconKey } from "@/schemas/story/v1/icons";

// Built-in choice icons (Twemoji, CC BY 4.0; see public/icons/ATTRIBUTION.md).
export function ChoiceIcon({ icon, size = 40, label }: { icon: IconKey; size?: number; label?: string }) {
  return <Image src={`/icons/${icon}.svg`} alt={label ?? icon} width={size} height={size} unoptimized />;
}
