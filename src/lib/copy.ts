import { toast } from "sonner";

export async function copy(text: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`已複製${what}`);
  } catch {
    toast.error("瀏覽器不允許複製，請手動選取");
  }
}
