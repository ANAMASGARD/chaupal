import { UserButton } from "@clerk/nextjs";
import { Menu } from "lucide-react";
import { Suspense } from "react";
import { LanguagePicker } from "@/components/i18n/language-picker";
import { NavMenu } from "@/components/nav-menu";
import { SiteHeader } from "@/components/site-header";

export function AppHeader() {
  return (
    <SiteHeader>
      <LanguagePicker />
      <UserButton />
      <Suspense
        fallback={
          <span className="flex h-12 items-center gap-2 border-[3px] border-black bg-white px-3 font-head shadow-md">
            <Menu className="size-6" aria-hidden />
            <span className="hidden sm:inline">Menu</span>
          </span>
        }
      >
        <NavMenu />
      </Suspense>
    </SiteHeader>
  );
}
