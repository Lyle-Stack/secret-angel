import { Switch as SwitchPrimitive } from "@base-ui/react/switch";

export function Switch(props: Omit<SwitchPrimitive.Root.Props, "className">) {
  return (
    <SwitchPrimitive.Root
      className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center border border-input bg-field p-0.5 outline-none after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-checked:border-primary data-checked:bg-primary/25 data-disabled:cursor-not-allowed data-disabled:opacity-50"
      data-slot="switch"
      {...props}
    >
      <SwitchPrimitive.Thumb
        className="h-full w-1/2 bg-muted-foreground transition-transform data-checked:translate-x-full data-checked:bg-primary"
        data-slot="switch-thumb"
      />
    </SwitchPrimitive.Root>
  );
}
