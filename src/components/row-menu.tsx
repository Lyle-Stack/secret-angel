import { EllipsisVertical } from "@gravity-ui/icons";
import { Button, Dropdown, Label } from "@heroui/react";

/** What can be done with one row of a list. */
export function RowMenu<Action extends string>({
  isDisabled = false,
  items,
  label,
  onAction,
}: {
  isDisabled?: boolean;
  items: readonly { id: Action; isDanger?: boolean; text: string }[];
  /** Read aloud: whose menu it is. */
  label: string;
  onAction: (action: Action) => void;
}) {
  return (
    <Dropdown>
      <Button
        aria-label={label}
        isDisabled={isDisabled}
        isIconOnly
        size="sm"
        variant="ghost"
      >
        <EllipsisVertical />
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu onAction={(id) => onAction(id as Action)}>
          {items.map(({ id, isDanger = false, text }) => (
            <Dropdown.Item
              id={id}
              key={id}
              textValue={text}
              variant={isDanger ? "danger" : "default"}
            >
              <Label>{text}</Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
