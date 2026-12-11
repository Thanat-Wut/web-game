import js from '@eslint/js'
import ts from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
export default [
  { ignores: ['**/dist/**', '**/node_modules/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...vue.configs['flat/essential'],
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: ts.parser } } },
  { files: ['apps/web/src/**/*', 'packages/*/src/**/*'], rules: {
    'no-restricted-imports': ['error', {patterns: ['node:*', 'pg', '**/server/**', '@colyseus/core', '@colyseus/ws-transport']}]
  } }
]
