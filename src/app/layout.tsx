import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppDataProvider } from "@/components/providers/app-data-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { getCurrentAuthUser } from "@/lib/server/current-auth-user";
import { loadPublicTaxonomyFromSupabase } from "@/lib/server/public-taxonomy-loader";
import { loadCurrentSavedActivityIds } from "@/lib/server/saved-activity-loader";
import { loadCurrentRegistrationsList } from "@/lib/server/registration-loader";
import "./globals.css";

export const metadata: Metadata = {
  title: "TDMU Activity Platform",
  description: "Bảng tin hoạt động sinh viên TDMU giai đoạn MVP.",
};

/**
 * Inline script to apply the saved theme before the first paint — prevents
 * flash of wrong theme (FOUC). Runs synchronously in the <head> before any
 * CSS or React hydration.
 */
const themeScript = `(function(){try{var t=localStorage.getItem('tdmu.theme.v1');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}else if(window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.setAttribute('data-theme','dark');}else{document.documentElement.setAttribute('data-theme','light');}}catch(e){}})();`;

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [initialSession, publicTaxonomy] = await Promise.all([
    getCurrentAuthUser(),
    loadPublicTaxonomyFromSupabase(),
  ]);
  const [initialSavedActivityIds, initialRegistrations] = initialSession
    ? await Promise.all([loadCurrentSavedActivityIds(), loadCurrentRegistrationsList()])
    : [[], []];

  return (
    <html suppressHydrationWarning data-scroll-behavior="smooth" data-theme="light" lang="vi">
      <head>
        {/* Anti-FOUC: apply theme synchronously before first paint */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: intentional inline script for FOUC prevention */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeProvider>
          <AppDataProvider
            initialCategories={publicTaxonomy.taxonomy.categories}
            initialFaculties={publicTaxonomy.taxonomy.faculties}
            initialOrganizations={publicTaxonomy.taxonomy.organizations}
            initialRegistrations={initialRegistrations}
            initialSavedActivityIds={initialSavedActivityIds}
            initialSession={initialSession}
          >
            {children}
          </AppDataProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
