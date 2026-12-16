import { useDeploymentUpdates } from "@convex-dev/static-hosting/react";
import { useMatch } from "react-router";

import { Notice } from "./layout";
import { Button } from "./ui/button";

/** Offers the new build to a page opened before it. Not on the projector. */
export function NewVersion() {
  const { reload, updateAvailable } = useDeploymentUpdates();
  const isProjector = useMatch("/stage/*") !== null;
  return updateAvailable && !isProjector ? (
    <Notice status="primary" title="網站有新版本">
      <Button onClick={reload} size="sm">
        重新載入
      </Button>
    </Notice>
  ) : null;
}
