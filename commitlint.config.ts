import type { UserConfig } from '@commitlint/types';

const config: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat', // new functionality
        'fix', // bug fixes
        'content', // writing or editing text content
        'chore', // maintenance, deps, config
        'docs', // documentation (AGENTS.md, README, docs/)
        'style', // CSS / visual-only changes
        'refactor', // code restructuring, no behaviour change
        'revert', // reverting a previous commit
      ],
    ],
  },
};

export default config;
