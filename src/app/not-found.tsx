import NotFoundBody from "./(site)/not-found";
import { ShellPage } from "@/components/site/shell-page";

/** Unknown URLs: 404 inside the same website shell. */
export default function NotFound() {
  return <ShellPage><NotFoundBody /></ShellPage>;
}
