# UI States

## Feed States

Loading:

- Show skeletons or simple loading state.

Empty:

- Show message when no activities match filters.
- Offer a way to clear filters.

Error:

- Show a plain error state.
- Do not expose technical details.

Data Missing:

- If no poster exists, use a clean placeholder or no image area.
- If no registration deadline exists, omit deadline or show "Chưa công bố".
- If no source URL exists, hide source link.

## Detail States

Found:

- Show full activity details.

Not Found:

- Show a clear not-found state.
- Offer link back to feed.

Expired:

- May show an expired badge.
- Do not remove detail page if user opens an old link.

## Filter States

- Selected filters must be visible.
- Clearing filters must be easy.
- Mobile filters should not block browsing.

## Accessibility States

- Focus states visible.
- Form controls labelled.
- Links distinguishable from plain text.
