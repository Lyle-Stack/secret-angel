import { Toaster as Sonner } from "sonner";

/** One at a time, at the bottom: away from the page's own navigation. */
export function Toaster() {
  return (
    <Sonner
      containerAriaLabel="通知"
      icons={{ error: "[!]", success: "[ok]" }}
      position="bottom-center"
      theme="dark"
      toastOptions={{
        classNames: {
          error: "border-destructive! text-destructive!",
          icon: "m-0! size-auto!",
          success: "border-primary! text-primary!",
          toast: "rounded-none! bg-popover! font-mono! text-base! shadow-none!",
        },
      }}
      visibleToasts={1}
    />
  );
}
