# Test Plan

## Unit Tests

Test:

- Filtering by faculty.
- Filtering by category.
- Filtering by registration deadline status.
- Published-only visibility.
- Keyword search.

## UI Flow Tests

Use Playwright after app code exists.

Flows:

- Open feed.
- Apply filters.
- Clear filters.
- Open detail page.
- Verify source/registration links render when available.
- Verify empty state.

## Responsive Checks

Viewports:

- Mobile narrow.
- Tablet or small laptop.
- Desktop.

Check:

- Filters usable.
- Activity cards not overflowing.
- Text not overlapping.
- Detail page readable.

## Manual QA

- Review wording for activity discovery scope.
- Confirm no feature outside spec appears.
- Confirm sample data contains no private student data.
