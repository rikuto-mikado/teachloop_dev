/**
 * Matches a `CompactSelect` picker's portal. Kept apart from the picker so `Modal` and
 * `Popover` (in the first-load bundle) can recognise it without pulling the picker in.
 */
export const SELECT_PORTAL = '[data-select-portal]';
/** The picker's trigger while its options are showing. */
export const OPEN_SELECT = '[role="combobox"][aria-expanded="true"]';
