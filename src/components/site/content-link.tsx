import type { ComponentProps } from "react";
import type { Link } from "@/content/schema";

/** An anchor for an editor-supplied link, opening a new tab when asked to. */
export function ContentLink({
  link,
  children,
  ...props
}: { link: Link } & Omit<ComponentProps<"a">, "href" | "target" | "rel">) {
  return (
    <a href={link.href} {...(link.newTab ? { target: "_blank", rel: "noopener" } : {})} {...props}>
      {children ?? link.label}
    </a>
  );
}
