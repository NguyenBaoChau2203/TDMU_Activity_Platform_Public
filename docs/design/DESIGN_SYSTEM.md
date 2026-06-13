# Design System

## Design Direction

Clean, student-friendly, mobile-first, practical.

The interface should feel like a useful activity board, not a heavy administrative portal and not a flashy landing page.

## Visual Principles

- Prioritize readability.
- Keep activity information scannable.
- Use restrained color.
- Avoid excessive gradients and decorative effects.
- Use consistent spacing and component patterns.
- Make deadlines and source links easy to find.

## Suggested Tokens

Colors:

- Primary: TDMU blue.
- Background: white or very light neutral.
- Surface: white.
- Text: near-black neutral.
- Muted text: gray.
- Success: green.
- Warning: amber.
- Danger: red.
- Info: blue.

Spacing:

- 4px base scale.
- Common spacing: 4, 8, 12, 16, 24, 32, 48.

Radius:

- Cards and panels: 8px or less.
- Buttons: follow component library defaults unless too rounded.

Typography:

- Use readable sans-serif.
- Avoid viewport-scaled font sizes.
- Use compact headings inside dashboards and forms.

## Component System

Use shadcn/ui + Radix UI once implementation begins.

Expected components:

- Button.
- Input.
- Select.
- Checkbox.
- Tabs.
- Dialog.
- Badge.
- Card for activity items only.
- Table for admin lists.
- Toast for short feedback.

## Activity Card Requirements

Show:

- Title.
- Organization.
- Date/time.
- Registration deadline when available.
- Category.
- Location/mode.

Do not hide core details behind hover-only interactions.
