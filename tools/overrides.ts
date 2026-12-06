// Colors changed from the VS Code theme because Orca would otherwise drop them (contrast too low).
// Each fix moves the color toward the text color (or away from it, for a surface) only as far as
// Orca's rule needs. `was` is the color the VS Code theme gives; the build fails if it changes, so
// a fix never silently applies to a different color. `was: null` fills a color the theme leaves
// unset.

type Fix = { value: string; was: string | null; why: string }

// Shared by Boreal and Boreal Darker: same source colors, both checked by the build.
const BOREAL_COMMON: Readonly<Record<string, Fix>> = {
  '--muted-foreground': {
    value: '#aab1bd',
    was: '#59606f',
    why: 'line-number grey is 2.3:1; secondary text needs 4.5:1 (64% toward the text color)'
  },
  '--primary': {
    value: '#5778a0',
    was: '#5e81ac',
    why: 'white button text is 4.0:1; needs 4.5:1 (7% darker)'
  },
  '--text-link': {
    value: '#6a98c5',
    was: '#5b8ec0',
    why: 'links are 4.2:1 on the editor; need 4.5:1 (12% toward the text color)'
  },
  '--diff-removed': {
    value: '#c6838c',
    was: '#bf616a',
    why: 'chat diff text, mixed from this hue, is 3.6:1; needs 4.5:1. File names keep their own red'
  }
}

/** App token fixes per theme id. */
export const APP_OVERRIDES: Readonly<Record<string, Readonly<Record<string, Fix>>>> = {
  boreal: {
    ...BOREAL_COMMON,
    '--git-decoration-deleted': {
      value: '#c16b74',
      was: '#bf616a',
      why: 'deleted file names are 2.75:1 on the sidebar; need 3:1 (8% toward the text color)'
    },
    '--ring': {
      value: '#5e687b',
      was: '#4c566a',
      why: 'focus ring is 1.5:1 on the sidebar; needs 2:1 (13% toward the text color)'
    }
  },
  'boreal-darker': {
    ...BOREAL_COMMON,
    '--ring': {
      value: '#596275',
      was: '#4c566a',
      why: 'focus ring is 1.7:1 on the sidebar; needs 2:1 (9% toward the text color)'
    }
  },
  'boreal-wave': {
    '--muted-foreground': {
      value: '#a2a6ad',
      was: '#424242',
      why: 'line-number grey is 1.6:1; secondary text needs 4.5:1 (64% toward the text color)'
    },
    '--sidebar-foreground': {
      value: '#86888b',
      was: '#616161',
      why: 'sidebar text is 2.6:1; needs 4.5:1 (31% toward the text color)'
    },
    '--tab-inactive-foreground': {
      value: '#86888b',
      was: '#616161',
      why: 'inactive tab text is 2.6:1; needs 4.5:1 (31% toward the text color)'
    },
    '--primary-foreground': {
      value: '#ffffff',
      was: null,
      why: "the theme sets no button.foreground; VS Code's default is white (6.2:1 on the button)"
    },
    '--diff-removed-background': {
      value: '#bf616a15',
      was: '#bf616a',
      why: 'an opaque red line hides the text (3.0:1); 8% is the most red that keeps 4.5:1'
    },
    '--diff-removed-emphasis': {
      value: '#bf616a15',
      was: '#bf616a',
      why: 'same as --diff-removed-background'
    }
  }
}

/** Syntax color fixes, by original color (lower case), for every variant. */
export const SYNTAX_OVERRIDES: Readonly<Record<string, Fix>> = {
  '#646695': {
    value: '#6d709c',
    was: '#646695',
    why: 'regex constants are 2.65:1; syntax needs 3:1 (8% toward the text color)'
  },
  '#000080': {
    value: '#6a6db3',
    was: '#000080',
    why: "Dark+'s legacy navy 'header' scope is 1.1:1; needs 3:1 (49% toward the text color)"
  }
}
