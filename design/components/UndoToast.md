# UndoToast

A short confirmation with an Undo, shown for 10 seconds after a worker accepts a shift.

- `ink` surface, `surface` text, Undo in `accent-on-dark`. It lifts with `shadow-sheet`, docked above the bottom edge of the phone screen.
- `role="status"` so screen readers announce it. After 10 seconds it changes to "Added to My shifts" and fades.
- Use it instead of an "Are you sure?" dialog.
