import { Confirm } from "./confirm";
import { Button } from "./ui/button";

export function LogoutButton({ onLogout }: { onLogout: () => void }) {
  return (
    <Confirm
      action="登出"
      onConfirm={onLogout}
      title="要登出嗎？"
      trigger={
        <Button size="sm" variant="ghost">
          登出
        </Button>
      }
    >
      下次要再輸入一次 4 碼密碼。
    </Confirm>
  );
}
