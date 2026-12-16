import { Avatar } from "@heroui/react";

export const LEFT_NAME = "已離開的夥伴";

export function PersonAvatar({
  name,
  size = "md",
  url,
}: {
  name: string;
  size?: "lg" | "md" | "sm";
  url: string | null;
}) {
  return (
    <Avatar size={size}>
      {url === null ? null : <Avatar.Image alt="" src={url} />}
      {/* The whole first character, even where it is an emoji. */}
      <Avatar.Fallback>{[...name][0]}</Avatar.Fallback>
    </Avatar>
  );
}
