import { exposeDeploymentQuery } from "@convex-dev/static-hosting";

import { components } from "./_generated/api";

/** Public: which build of the site is online, so an open page can offer it. */
export const { getCurrentDeployment } = exposeDeploymentQuery(
  components.staticHosting
);
