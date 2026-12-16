import { Avatar } from "@heroui/react";

export const LEFT_NAME = "已離開的夥伴";

export function PersonAvatar({
  className,
  name,
  size = "md",
  url,
}: {
  /** Where one person is the subject, larger than HeroUI's largest. */
  className?: string;
  name: string;
  size?: "lg" | "md" | "sm";
  url: string | null;
}) {
  return (
    <Avatar className={className} size={size}>
      {url === null ? null : <Avatar.Image alt="" src={url} />}
      {/* The whole first character, even where it is an emoji. */}
      <Avatar.Fallback className={className && "text-4xl"}>
        {[...name][0]}
      </Avatar.Fallback>
    </Avatar>
  );
}
