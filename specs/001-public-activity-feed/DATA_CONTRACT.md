# Data Contract

## Activity

Recommended TypeScript shape for seed data:

```ts
type Activity = {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  description: string;
  organizationId: string;
  categoryId: string;
  facultyId?: string;
  tagIds: string[];
  startTime: string;
  endTime?: string;
  registrationDeadline?: string;
  location?: string;
  mode: "online" | "offline" | "hybrid";
  registrationUrl?: string;
  sourceUrl?: string;
  posterUrl?: string;
  status: "draft" | "pending" | "published" | "expired";
};
```

## Organization

```ts
type Organization = {
  id: string;
  slug: string;
  name: string;
  type: "faculty" | "institute" | "club" | "youth_union" | "association" | "other";
  facultyId?: string;
};
```

## Faculty

```ts
type Faculty = {
  id: string;
  slug: string;
  name: string;
};
```

## Category

```ts
type ActivityCategory = {
  id: string;
  slug: string;
  name: string;
};
```

## Tag

```ts
type ActivityTag = {
  id: string;
  slug: string;
  name: string;
};
```

## Public Visibility Rule

Only activities with `status: "published"` appear in the public feed.
