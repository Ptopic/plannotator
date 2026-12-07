import { defineShortcutScope } from '../core';

export const reviewChangeNavigationShortcuts = defineShortcutScope({
  id: 'review-change-navigation',
  title: 'Change Navigation',
  shortcuts: {
    nextChange: {
      description: 'Jump to next changed block',
      bindings: ['Alt+ArrowDown'],
      section: 'Change Navigation',
      preventDefault: true,
    },
    previousChange: {
      description: 'Jump to previous changed block',
      bindings: ['Alt+ArrowUp'],
      section: 'Change Navigation',
      preventDefault: true,
    },
  },
});
