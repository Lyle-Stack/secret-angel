import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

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
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        disabled={isDisabled}
        render={
          <Button className="text-foreground" size="icon" variant="ghost" />
        }
      >
        ⋮
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {items.map(({ id, isDanger = false, text }) => (
          <DropdownMenuItem
            key={id}
            onClick={() => onAction(id)}
            variant={isDanger ? "destructive" : "default"}
          >
            {text}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
