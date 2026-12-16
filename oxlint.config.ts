import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import react from "ultracite/oxlint/react";

export default defineConfig({
  env: core.env,
  extends: [core, react, selectJsPlugins(["react-doctor"])],
  ignorePatterns: ["convex/_generated/**", "docs/**"],
  overrides: [
    {
      // Convex refuses a hyphen in a module path, so kebab-case cannot work here.
      files: ["convex/**"],
      rules: { "unicorn/filename-case": "off" },
    },
    {
      files: ["**/*.test.ts", "shared/testing.ts"],
      rules: {
        "react-doctor/js-combine-iterations": "off",
        "react-doctor/js-set-map-lookups": "off",
        "unicorn/consistent-function-scoping": "off",
      },
    },
  ],
  rules: {
    "func-style": "off",
    "no-await-expression-member": "off",
    "no-await-in-loop": "off",
    "no-inline-comments": "off",
    "no-plusplus": "off",
    "no-use-before-define": "off",
    "prefer-destructuring": "off",
    "react-doctor/async-await-in-loop": "off",
    "react-hooks/exhaustive-deps": "error",
  },
  settings: jsPluginSettings,
});
