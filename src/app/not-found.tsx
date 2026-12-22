import { Compass, Home, MessageSquare } from "lucide-react";
import { ErrorShell } from "@/components/errors/ErrorShell";

export default function NotFound() {
  return (
    <ErrorShell
      code="404 · Page not found"
      title="We couldn't find that page"
      message="The link may be old or mistyped. Everything else is working — pick a place to continue."
      actions={[
        { kind: "link", href: "/", label: "Home", icon: <Home aria-hidden />, primary: true },
        { kind: "link", href: "/services", label: "Services", icon: <Compass aria-hidden /> },
        { kind: "link", href: "/contact", label: "Contact", icon: <MessageSquare aria-hidden /> },
      ]}
    />
  );
}
