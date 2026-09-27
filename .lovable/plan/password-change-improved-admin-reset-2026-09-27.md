# Password change & improved admin reset

## 1. Change password while signed in (every role)

- New **"Change password"** button in the app header (next to Sign out, all pages) opening a small dialog in the existing black-and-white style.
- Form: **Current password**, **New password**, **Confirm new password** — min 6 characters, confirm must match.
- Calls the auth service to update the password with the current password included, so a stolen unlocked browser can't change it. Server-side "require current password" setting is switched on.
- Success closes the dialog with a confirmation; wrong current password or mismatch shows an inline error.

## 2. Improved admin reset (Members panel)

- The **Reset password** action gets a two-step confirmation ("Reset password?" → "Yes, reset") so it can't be fired accidentally.
- After resetting, the admin sees a clear note: *the member will choose a new password the next time they sign in*.
- The member's next sign-in then shows a reset-specific prompt — **"Your password was reset by an admin — choose a new one"** — instead of the current "First time here" text.

## 3. Small database change

- One new flag on profiles (`password_reset_pending`) set when an admin resets a member's password and cleared once the member sets the new one. This is what lets the sign-in page show the right message. Read access via the existing name-list function; no data exposed publicly.

## Scope notes

- No email-based reset: team members keep asking an admin to reset, and Admin/Committee already have the email link option if ever needed later.
- Works for name-only members too — a signed-in member can change their own password from the header.

## Files touched

- `src/components/app-shell.tsx` — header button + change-password dialog.
- `src/components/admin/members-panel.tsx` — confirm step + admin note.
- `src/lib/member-auth.functions.ts` — return the reset flag in the sign-in name list; clear it in the set-password function.
- `src/lib/members.server.ts` — admin reset sets the new flag.
- `src/routes/auth.tsx` — reset-specific copy on the member password step.
- Database migration + auth setting (require current password), types regenerated after.
