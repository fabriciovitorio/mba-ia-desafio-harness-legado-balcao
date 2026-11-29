import tseslint from 'typescript-eslint'

const suppressions = {
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (/\beslint-disable(?:-next-line|-line)?\b|@ts-(?:ignore|expect-error|nocheck)\b/.test(comment.value)) {
            context.report({ loc: comment.loc, message: 'Diretiva de supressão proibida.' })
          }
        }
      },
    }
  },
}

export default [
  { ignores: ['api/dist/**', 'web/dist/**'] },
  {
    files: ['{api,web}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: { parser: tseslint.parser },
    linterOptions: { noInlineConfig: true },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', {
        args: 'all',
        argsIgnorePattern: '^_',
      }],
    },
  },
  {
    files: ['{api,web}/src/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    plugins: { balcao: { rules: { suppressions } } },
    rules: { 'balcao/suppressions': 'error' },
  },
]
