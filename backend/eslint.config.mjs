import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

const WHY_COMMENT_PATTERN = /^ WHY:\s+\S.{7,}$/;
const PASCAL_CASE_PATTERN = /^[A-Z][a-zA-Z0-9]*$/;

const antiSlopPlugin = {
  rules: {
    "no-unnecessary-comments": {
      meta: {
        type: "problem",
        docs: {
          description:
            "Disallow unnecessary, narrating, or commented-out code comments; only allow explicit `// WHY: <reason>` comments for non-obvious constraints.",
        },
        schema: [],
        messages: {
          unnecessaryComment:
            "Unnecessary comment detected. Write self-documenting code instead, or prefix with `// WHY: <reason>` only for non-obvious constraints.",
        },
      },
      create(context) {
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              const isValidWhyComment =
                comment.type === "Line" && WHY_COMMENT_PATTERN.test(comment.value);

              if (!isValidWhyComment) {
                context.report({
                  loc: comment.loc,
                  messageId: "unnecessaryComment",
                });
              }
            }
          },
        };
      },
    },
    "pascal-case-function-variables": {
      meta: {
        type: "suggestion",
        docs: {
          description:
            "Enforce PascalCase naming on arrow function and function expression variables.",
        },
        schema: [],
        messages: {
          mustBePascalCase:
            "Function variable `{{name}}` must be named in PascalCase.",
        },
      },
      create(context) {
        return {
          VariableDeclarator(node) {
            const isFunctionInit =
              node.init?.type === "ArrowFunctionExpression" ||
              node.init?.type === "FunctionExpression";

            if (
              isFunctionInit &&
              node.id.type === "Identifier" &&
              !PASCAL_CASE_PATTERN.test(node.id.name)
            ) {
              context.report({
                node: node.id,
                messageId: "mustBePascalCase",
                data: { name: node.id.name },
              });
            }
          },
        };
      },
    },
  },
};

export default defineConfig([
  globalIgnores(["dist/**", "node_modules/**", "src/generated/**"]),
  {
    files: ["src/**/*.ts"],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.strictTypeChecked,
      ...tseslint.configs.stylisticTypeChecked,
    ],
    plugins: {
      "anti-slop": antiSlopPlugin,
    },
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-unsafe-argument": "error",
      "@typescript-eslint/no-unsafe-type-assertion": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-expect-error": true,
          "ts-ignore": true,
          "ts-nocheck": true,
          "ts-check": false,
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],
      "@typescript-eslint/explicit-function-return-type": [
        "error",
        {
          allowExpressions: true,
        },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "after-used",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "default",
          format: ["camelCase"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        {
          selector: "import",
          format: ["camelCase", "PascalCase"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        {
          selector: "variable",
          format: ["camelCase", "UPPER_CASE", "PascalCase"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        {
          selector: "parameter",
          format: ["camelCase"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        {
          selector: "function",
          format: ["PascalCase"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        {
          selector: "typeLike",
          format: ["PascalCase"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        {
          selector: "enumMember",
          format: ["UPPER_CASE"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        {
          selector: "objectLiteralProperty",
          format: null,
        },
      ],
      "id-length": [
        "error",
        {
          min: 2,
          properties: "always",
          exceptions: [],
        },
      ],
      "no-inline-comments": "error",
      "no-warning-comments": [
        "error",
        {
          terms: ["todo", "fixme", "hack", "xxx", "temp"],
          location: "anywhere",
        },
      ],
      "anti-slop/no-unnecessary-comments": "error",
      "anti-slop/pascal-case-function-variables": "error",
    },
  },
]);
