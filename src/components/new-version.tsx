import { useDeploymentUpdates } from "@convex-dev/static-hosting/react";
import { Button } from "@heroui/react";
import { useMatch } from "react-router";

import { Notice } from "./layout";

/** Offers the new build to a page opened before it. Not on the projector. */
export function NewVersion() {
  const { reload, updateAvailable } = useDeploymentUpdates();
  const isProjector = useMatch("/stage/*") !== null;
  return updateAvailable && !isProjector ? (
    <Notice status="accent" title="網站有新版本">
      <Button onPress={reload} size="sm">
        重新載入
      </Button>
    </Notice>
  ) : null;
}
