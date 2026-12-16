import { Button } from "@heroui/react";

import { Confirm } from "./confirm";

export function LogoutButton({ onLogout }: { onLogout: () => void }) {
  return (
    <Confirm
      action="登出"
      onConfirm={onLogout}
      title="要登出嗎？"
      trigger={
        <Button size="sm" variant="tertiary">
          登出
        </Button>
      }
    >
      下次要再輸入一次 4 碼密碼。
    </Confirm>
  );
}
