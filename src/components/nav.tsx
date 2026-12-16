import { buttonVariants } from "@heroui/react";
import { NavLink } from "react-router";

export function Nav({
  label,
  links,
}: {
  label: string;
  links: readonly { text: string; to: string }[];
}) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto py-1">
      {links.map(({ text, to }) => (
        <NavLink
          className={({ isActive }) =>
            buttonVariants({
              size: "sm",
              variant: isActive ? "primary" : "ghost",
            })
          }
          end
          key={to}
          to={to}
        >
          {text}
        </NavLink>
      ))}
    </nav>
  );
}
