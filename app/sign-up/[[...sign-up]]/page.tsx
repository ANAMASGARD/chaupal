import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";

const clerkAppearance = {
  variables: {
    colorPrimary: "#ffb703",
    colorBackground: "#fff1c9",
    colorText: "#000000",
    colorInputBackground: "#ffffff",
    borderRadius: "0px",
  },
  elements: {
    card: "border-[3px] border-black shadow-xl rounded-none",
    headerTitle: "font-head text-2xl",
    socialButtonsBlockButton: "border-[3px] border-black shadow-md min-h-12 font-semibold",
    formButtonPrimary: "border-[3px] border-black bg-genda text-black shadow-md min-h-12",
    footerActionLink: "font-semibold text-neel",
  },
} as const;

export default function SignUpPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex flex-1 flex-col items-center justify-center px-5 py-12">
        <p lang="hi" className="mb-6 text-center text-2xl font-extrabold text-mor">परिवार के लिए नया खाता</p>
        <Suspense fallback={<p className="text-xl">Loading sign-up…</p>}>
          <SignUp appearance={clerkAppearance} fallbackRedirectUrl="/dashboard" signInUrl="/sign-in" />
        </Suspense>
      </main>
    </>
  );
}