/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin_accounts from "../admin/accounts.js";
import type * as admin_content from "../admin/content.js";
import type * as admin_events from "../admin/events.js";
import type * as admin_library from "../admin/library.js";
import type * as admin_missions from "../admin/missions.js";
import type * as admin_pairing from "../admin/pairing.js";
import type * as admin_players from "../admin/players.js";
import type * as admin_reveal from "../admin/reveal.js";
import type * as admin_rounds from "../admin/rounds.js";
import type * as auth from "../auth.js";
import type * as bootstrap from "../bootstrap.js";
import type * as cleanup from "../cleanup.js";
import type * as crons from "../crons.js";
import type * as dev from "../dev.js";
import type * as functions from "../functions.js";
import type * as lib_admins from "../lib/admins.js";
import type * as lib_bytes from "../lib/bytes.js";
import type * as lib_codes from "../lib/codes.js";
import type * as lib_deletion from "../lib/deletion.js";
import type * as lib_fail from "../lib/fail.js";
import type * as lib_game from "../lib/game.js";
import type * as lib_images from "../lib/images.js";
import type * as lib_loginGuard from "../lib/loginGuard.js";
import type * as lib_names from "../lib/names.js";
import type * as lib_pins from "../lib/pins.js";
import type * as lib_publicValues from "../lib/publicValues.js";
import type * as lib_rateLimits from "../lib/rateLimits.js";
import type * as lib_rows from "../lib/rows.js";
import type * as lib_sessions from "../lib/sessions.js";
import type * as library from "../library.js";
import type * as player from "../player.js";
import type * as reveal from "../reveal.js";
import type * as staticHosting from "../staticHosting.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "admin/accounts": typeof admin_accounts;
  "admin/content": typeof admin_content;
  "admin/events": typeof admin_events;
  "admin/library": typeof admin_library;
  "admin/missions": typeof admin_missions;
  "admin/pairing": typeof admin_pairing;
  "admin/players": typeof admin_players;
  "admin/reveal": typeof admin_reveal;
  "admin/rounds": typeof admin_rounds;
  auth: typeof auth;
  bootstrap: typeof bootstrap;
  cleanup: typeof cleanup;
  crons: typeof crons;
  dev: typeof dev;
  functions: typeof functions;
  "lib/admins": typeof lib_admins;
  "lib/bytes": typeof lib_bytes;
  "lib/codes": typeof lib_codes;
  "lib/deletion": typeof lib_deletion;
  "lib/fail": typeof lib_fail;
  "lib/game": typeof lib_game;
  "lib/images": typeof lib_images;
  "lib/loginGuard": typeof lib_loginGuard;
  "lib/names": typeof lib_names;
  "lib/pins": typeof lib_pins;
  "lib/publicValues": typeof lib_publicValues;
  "lib/rateLimits": typeof lib_rateLimits;
  "lib/rows": typeof lib_rows;
  "lib/sessions": typeof lib_sessions;
  library: typeof library;
  player: typeof player;
  reveal: typeof reveal;
  staticHosting: typeof staticHosting;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  staticHosting: import("@convex-dev/static-hosting/_generated/component.js").ComponentApi<"staticHosting">;
};
