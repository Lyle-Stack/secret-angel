import { useLogout } from "../lib/use-logout";
import { Confirm } from "./confirm";
import { Button } from "./ui/button";

export function LogoutButton() {
  const logout = useLogout();
  return (
    <Confirm
      action="登出"
      onConfirm={logout}
      title="要登出嗎？"
      trigger={
        <Button size="sm" variant="ghost">
          登出
        </Button>
      }
    >
      這台裝置會全部登出。下次要再輸入一次 4 碼密碼。
    </Confirm>
  );
}
