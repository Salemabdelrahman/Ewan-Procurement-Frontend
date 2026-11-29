// @ts-check
import eslint from '@eslint/js';
import angular from 'angular-eslint';
import boundaries from 'eslint-plugin-boundaries';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

/**
 * Architecture rules. Dependencies point in one direction only:
 *   shared <- core <- layouts / features <- app root
 * Features never import each other.
 */
const elements = [
  { type: 'shared-business', pattern: 'src/app/shared/business' },
  { type: 'shared-ui', pattern: 'src/app/shared/*' },
  { type: 'core', pattern: 'src/app/core' },
  { type: 'layouts', pattern: 'src/app/layouts' },
  { type: 'feature', pattern: 'src/app/features/*', capture: ['feature'] },
  { type: 'composition', pattern: 'src/app/composition' },
  { type: 'environments', pattern: 'src/environments' },
  { type: 'testing', pattern: 'src/testing' },
];

const allow = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types: to } } },
});

export default tseslint.config(
  { ignores: ['dist/**', '.angular/**', 'coverage/**'] },
  {
    files: ['src/**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.strict,
      ...tseslint.configs.stylistic,
      ...angular.configs.tsRecommended,
      prettier,
    ],
    processor: angular.processInlineTemplates,
    plugins: { boundaries },
    settings: {
      'boundaries/elements': elements,
      'boundaries/include': ['src/**/*.ts'],
      'import/resolver': { typescript: { project: './tsconfig.json' } },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/no-invalid-void-type': 'off',
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        [
          { type: 'element', prefix: 'app', style: 'kebab-case' },
          { type: 'attribute', prefix: 'app', style: 'camelCase' },
        ],
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', reportUsedIgnorePattern: false },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            allow('shared-ui', ['shared-ui']),
            allow('shared-business', ['shared-ui', 'shared-business']),
            allow('core', ['shared-ui', 'core', 'environments']),
            allow('layouts', ['shared-ui', 'shared-business', 'core', 'layouts']),
            allow('feature', ['shared-ui', 'shared-business', 'core']),
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: {
                  element: {
                    type: 'feature',
                    captured: { feature: '{{ from.element.captured.feature }}' },
                  },
                },
              },
            },
            allow('composition', [
              'core',
              'feature',
              'layouts',
              'shared-ui',
              'shared-business',
              'environments',
            ]),
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/*.ts', 'src/main.ts', 'src/**/*.spec.ts', 'src/testing/**/*.ts'],
    rules: { 'boundaries/dependencies': 'off' },
  },
  {
    files: ['src/**/*.spec.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-empty-function': 'off',
    },
  },
  {
    files: ['src/**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
      prettier,
    ],
    rules: {
      // appIconButton renders its icon and sets aria-label from the required `label` input.
      '@angular-eslint/template/elements-content': ['error', { allowList: ['appIconButton'] }],
    },
  },
);
