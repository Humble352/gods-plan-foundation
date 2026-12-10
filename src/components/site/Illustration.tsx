import { BookOpen, Gift, GraduationCap, HandHeart, Heart, Sparkles, Sprout, Users } from "lucide-react";

/**
 * Brand illustrations used in place of stock photography. We deliberately do
 * not use photos of real children unless an administrator uploads images with
 * documented consent and safeguarding approval.
 */
const variants = {
  "hearts-of-hope": { Icon: Heart, from: "#13968f", to: "#0c2340", accent: "#f0b84a" },
  "back-to-school": { Icon: BookOpen, from: "#2f5d93", to: "#0c2340", accent: "#5cc7c0" },
  "future-leaders": { Icon: GraduationCap, from: "#0d635f", to: "#132f52", accent: "#f6cf7d" },
  "community-care": { Icon: HandHeart, from: "#1b3d66", to: "#0d7c77", accent: "#f0b84a" },
  "christmas-giving": { Icon: Gift, from: "#0f4f4c", to: "#234b7c", accent: "#f6cf7d" },
  youth: { Icon: Sparkles, from: "#13968f", to: "#1b3d66", accent: "#f6cf7d" },
  community: { Icon: Users, from: "#234b7c", to: "#0d635f", accent: "#f0b84a" },
  growth: { Icon: Sprout, from: "#0d7c77", to: "#0c2340", accent: "#f6cf7d" },
  default: { Icon: Heart, from: "#13968f", to: "#0c2340", accent: "#f0b84a" },
} as const;

export type IllustrationVariant = keyof typeof variants;

export function Illustration({
  variant = "default",
  className = "",
  iconSize = "h-14 w-14",
}: {
  variant?: string;
  className?: string;
  iconSize?: string;
}) {
  const v = variants[(variant in variants ? variant : "default") as IllustrationVariant];
  const id = `ill-${variant}`;
  return (
    <div className={`relative overflow-hidden ${className}`} aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={v.from} />
            <stop offset="1" stopColor={v.to} />
          </linearGradient>
          <radialGradient id={`${id}-glow`} cx="0.75" cy="0.2" r="0.6">
            <stop offset="0" stopColor={v.accent} stopOpacity="0.55" />
            <stop offset="1" stopColor={v.accent} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="260" fill={`url(#${id}-bg)`} />
        <rect width="400" height="260" fill={`url(#${id}-glow)`} />
        <circle cx="330" cy="40" r="90" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="1.5" />
        <circle cx="330" cy="40" r="130" fill="none" stroke="#fff" strokeOpacity="0.08" strokeWidth="1.5" />
        <path d="M0 210 C 90 170, 170 240, 260 200 S 400 170, 400 170 V260 H0Z" fill="#fff" fillOpacity="0.07" />
        <path d="M0 232 C 110 200, 200 262, 300 226 S 400 214, 400 214 V260 H0Z" fill="#fff" fillOpacity="0.08" />
        <circle cx="60" cy="70" r="3" fill="#fff" fillOpacity="0.5" />
        <circle cx="96" cy="44" r="2" fill="#fff" fillOpacity="0.4" />
        <circle cx="140" cy="86" r="2.5" fill={v.accent} fillOpacity="0.8" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex items-center justify-center rounded-full bg-white/12 p-6 ring-1 ring-white/25 backdrop-blur-sm">
          <v.Icon className={`${iconSize} text-white`} strokeWidth={1.4} />
        </div>
      </div>
    </div>
  );
}
