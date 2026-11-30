import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { T } from "@/components/i18n/i18n-provider";
import { LanguagePicker } from "@/components/i18n/language-picker";
import { SiteHeader } from "@/components/site-header";

function SignInLink() {
  return (
    <Link href="/sign-in" className="flex h-12 items-center border-[3px] border-black bg-white px-4 font-head shadow-md">
      <T k="nav.signin" />
    </Link>
  );
}

export function LandingHeader() {
  return (
    <SiteHeader>
      <LanguagePicker />
      <Suspense fallback={<SignInLink />}>
        <Show when="signed-in">
          <Link
            href="/dashboard"
            className="hidden h-12 items-center border-[3px] border-black bg-genda px-4 font-head shadow-md sm:flex"
          >
            <T k="nav.home" />
          </Link>
          <UserButton appearance={{ elements: { avatarBox: "h-10 w-10 border-2 border-black" } }} />
        </Show>
        <Show when="signed-out">
          <SignInLink />
        </Show>
      </Suspense>
    </SiteHeader>
  );
}
