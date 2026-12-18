import { Facebook, Globe, Instagram, Linkedin, Music2, Twitter, Youtube } from "lucide-react";

/** Generic platform glyphs (lucide icons; TikTok uses a neutral music note). */
export function SocialIcon({ platform, className }: { platform: string; className?: string }) {
  const Icon = { facebook: Facebook, instagram: Instagram, youtube: Youtube, linkedin: Linkedin, x: Twitter, twitter: Twitter, tiktok: Music2 }[platform] ?? Globe;
  return <Icon className={className} aria-hidden />;
}
