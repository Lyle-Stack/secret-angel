import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import react from "ultracite/oxlint/react";

export default defineConfig({
  env: core.env,
  extends: [core, react, selectJsPlugins(["react-doctor"])],
  ignorePatterns: [
    "convex/_generated/**",
    "docs/**",
    // Copied, and kept as published.
    "src/components/ascii/**",
    "src/lib/ascii/**",
  ],
  overrides: [
    {
      files: ["src/**"],
      rules: {
        // Base UI ties a label to the field around it.
        "jsx-a11y/label-has-associated-control": "off",
        // The page and the backend have different origins in development, and
        // a Convex client sends no cookie (docs/adr/0002).
        "react-doctor/auth-token-in-web-storage": "off",
        // A ListTable column's `cell` is called as a function, so it is no
        // component and nothing remounts.
        "react/no-unstable-nested-components": "off",
      },
    },
    {
      files: ["src/components/ui/**"],
      rules: {
        // As shadcn/ui writes them: a component beside its variants.
        "react-doctor/only-export-components": "off",
      },
    },
    {
      files: ["src/routes/show/**"],
      rules: {
        // What is published keeps its order, and who left has no id to use.
        "react-doctor/no-array-index-as-key": "off",
        "react/no-array-index-key": "off",
      },
    },
    {
      files: ["convex/**"],
      rules: {
        // Reads follow the check that allows them, on purpose.
        "react-doctor/server-sequential-independent-await": "off",
        // Convex refuses a hyphen in a module path, so no kebab-case here.
        "unicorn/filename-case": "off",
      },
    },
    {
      files: ["**/*.test.ts", "shared/testing.ts"],
      rules: {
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
    // An event holds 30 people at most, so these two save nothing.
    "react-doctor/js-combine-iterations": "off",
    "react-doctor/js-set-map-lookups": "off",
    "react-hooks/exhaustive-deps": "error",
  },
  settings: jsPluginSettings,
});
