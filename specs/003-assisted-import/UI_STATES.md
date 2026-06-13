# UI States

## Empty Input

- Show textarea and source URL input.
- Analyze button should require non-empty raw text.
- Source URL can be optional, but if present should be preserved.

## Parsing

- Disable analyze button while parsing.
- Keep raw text visible.
- Do not show a blocking full-page loader.

## Parsed Suggestion

Show:

- Raw text preview in a collapsed or scrollable panel.
- Warning list if parser confidence is low or fields are missing.
- Editable fields for all suggested activity values.
- Save as draft and save as pending actions.

Required editable fields:

- Title.
- Organization.
- Category.
- Start time.
- Description.
- Status limited to `draft` or `pending`.
- Source URL.
- Registration URL.
- Location.
- Mode.
- Tags if simple.

## Ambiguous Content

- Do not crash.
- Show warning for missing date/title/location.
- Keep editable form available when enough fields can be reviewed.
- Admin must fill required fields before save.

## Save Success

- Create local source import record if implemented.
- Create local activity with `draft` or `pending` status.
- Redirect to admin dashboard.
- Dashboard should include the new item.

## Save Error

- Show inline validation for missing required fields.
- Preserve raw text and parsed suggestion.
- Do not create partial public activity.

## Public Visibility

- Draft and pending activities do not appear on public feed.
- Published activity appears only after explicit admin publish from dashboard.
- Raw import text never appears in public UI.

## Accessibility

- Textarea, source URL input, warning region, and editable fields need labels.
- Focus state must be visible.
- Buttons must have readable contrast.
- Form should be usable on mobile without overlapping text.
