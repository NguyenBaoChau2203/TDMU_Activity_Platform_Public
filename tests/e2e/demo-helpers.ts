import type { Page } from "@playwright/test";
import { activityFixtures } from "../fixtures/activities";
import { categoryFixtures, facultyFixtures, organizationFixtures } from "../fixtures/taxonomy";

export async function seedDemoActivities(page: Page) {
  const payload = {
    activities: activityFixtures,
    categories: categoryFixtures,
    faculties: facultyFixtures,
    organizations: organizationFixtures,
  };
  const seed = ({ activities, categories, faculties, organizations }: typeof payload) => {
    if (shouldSeed("tdmu.localActivities.v1")) {
      window.localStorage.setItem("tdmu.localActivities.v1", JSON.stringify(activities));
    }
    if (shouldSeed("tdmu.localCategories.v1")) {
      window.localStorage.setItem("tdmu.localCategories.v1", JSON.stringify(categories));
    }
    if (shouldSeed("tdmu.localFaculties.v1")) {
      window.localStorage.setItem("tdmu.localFaculties.v1", JSON.stringify(faculties));
    }
    if (shouldSeed("tdmu.localOrganizations.v1")) {
      window.localStorage.setItem("tdmu.localOrganizations.v1", JSON.stringify(organizations));
    }

    function shouldSeed(key: string) {
      const current = window.localStorage.getItem(key);
      if (!current) return true;

      try {
        const parsed = JSON.parse(current);
        return Array.isArray(parsed) && parsed.length === 0;
      } catch {
        return false;
      }
    }
  };

  await page.addInitScript(seed, payload);

  if (page.url().startsWith("http")) {
    await page.evaluate(seed, payload);
  }
}
