import tseslint from "typescript-eslint";

export default [
  { ignores: [".agents/**", ".cache/**", "output/**", "logs/**", "public/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXAttribute[name.name='style'] Property:matches([key.name=/^(animation|transition)/], [key.value=/^(animation|transition)/])",
          message:
            "Dùng useCurrentFrame() để chuyển động chạy theo từng khung hình.",
        },
      ],
    },
  },
];
