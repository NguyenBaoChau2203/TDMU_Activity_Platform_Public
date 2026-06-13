import { RegistrationsPage } from "@/components/activity/registrations-page";
import { loadCurrentRegistrations } from "@/lib/server/registration-loader";

export default async function Page() {
  const result = await loadCurrentRegistrations();

  return (
    <RegistrationsPage
      initialItems={result.items}
      initialMessage={result.message}
      initialUser={result.user}
    />
  );
}
