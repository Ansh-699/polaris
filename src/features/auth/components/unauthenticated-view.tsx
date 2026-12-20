"use client";

import { SignIn } from "@clerk/nextjs";
import { BookOpen } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

function StarChart() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 560 250"
      className="pointer-events-none absolute -z-10 top-0 right-0 hidden w-[33%] overflow-visible opacity-80 min-[375px]:block sm:-top-3 lg:relative lg:top-auto lg:mt-8 lg:w-full lg:opacity-100"
    >
      <defs>
        <radialGradient id="sky">
          <stop stopColor="#226bff" stopOpacity=".6" />
          <stop offset="1" stopColor="#144dcd" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="halo">
          <stop stopColor="#fff" />
          <stop offset=".12" stopColor="#7be9ff" stopOpacity=".8" />
          <stop offset="1" stopColor="#0084ff" stopOpacity="0" />
        </radialGradient>
        <pattern id="stars" width="252" height="185" patternUnits="userSpaceOnUse" fill="#caf0ff">
          <path d="M10 132h1M72 2h1M226 78h1M120 61h1M80 174h1M202 123h1" stroke="#fff" />
          <circle cx="35" cy="70" r="1.5" />
          <circle cx="170" cy="21" r="1.8" />
          <circle cx="131" cy="149" r="1" />
        </pattern>
        <radialGradient id="fade">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="horizon">
          <ellipse cx="270" cy="150" rx="560" ry="340" fill="url(#fade)" />
        </mask>
      </defs>
      <ellipse cx="320" cy="130" rx="540" ry="340" fill="url(#sky)" />
      <g mask="url(#horizon)">
        <rect x="-300" y="-200" width="1160" height="710" fill="url(#stars)" />
        <g transform="translate(447 66)" stroke="#90baff" fill="none" strokeOpacity=".35">
          {[72, 155, 255, 367, 492].map(r => <circle key={r} r={r} />)}
          <circle r="166" strokeDasharray="1 7" strokeWidth="5" />
          <path d="M-760 0H380 M0-360V420 M-720-240L720 240 M-720 240L720-240 M-425 425L425-425" strokeDasharray="4 8" />
        </g>
      </g>
      <path d="M447 66L345 75L261 114L191 171L52 139L27 201L161 225L191 171" stroke="#95ceff" fill="none" strokeWidth="1.5" />
      {[[345, 75], [261, 114], [191, 171], [52, 139], [27, 201], [161, 225]].map(([cx, cy]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r="23" fill="url(#halo)" />
          <circle cx={cx} cy={cy} r="3.5" fill="#fff" />
        </g>
      ))}
      <g transform="translate(447 66)">
        <circle r="78" fill="url(#halo)" />
        <path d="M-56 0Q-3-2 0-64Q3-2 56 0Q3 2 0 64Q-3 2-56 0" fill="white" />
        <path d="M-15-15L15 15M-15 15L15-15" stroke="#fff" strokeWidth="1.5" />
      </g>
      <g fill="#bddaff" className="hidden font-mono text-[13px] lg:block">
        <text x="471" y="96">Polaris</text>
        <text x="26" y="118">Kochab</text>
      </g>
    </svg>
  );
}

export const UnauthenticatedView = () => {
  const pathname = usePathname();

  return (
    <main className="relative isolate min-h-dvh overflow-x-clip bg-[#060c1b] text-white [color-scheme:dark]">
      <div className="mx-auto flex min-h-dvh max-w-[1250px] flex-col px-5 sm:px-12 lg:px-16">
        <header className="flex items-center justify-between py-6 lg:py-10">
          <div className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight">
            <Image src="/logo.svg" alt="" width={36} height={36} />
            Polaris
          </div>
          <a
            className="flex items-center gap-2 rounded py-2 text-sm font-medium text-[#c1d3ed] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4"
            href="/guide"
            target="_blank"
            rel="noreferrer"
          >
            <BookOpen aria-hidden="true" size={17} /> Docs
          </a>
        </header>
        <div className="grid flex-1 content-center items-center justify-items-center gap-7 pb-10 lg:grid-cols-[1.3fr_1fr] lg:gap-14 lg:pb-24">
          <div className="relative max-w-[27rem] lg:max-w-none">
            <h1 className="text-[clamp(2rem,6vw,3rem)] leading-[1.07] font-semibold tracking-[-0.035em] lg:text-[clamp(3.25rem,5vw,4.25rem)]">
              Build with React.<br />Run it here.
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-[#b8c9e3] lg:mt-6 lg:text-lg">
              Try a React challenge in your browser. Sign in to save projects, run Node.js and invite another editor.
            </p>
            <Link href="/play" data-feature="playground" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#b8dcff] px-5 py-3 font-semibold text-[#091932] hover:bg-white">
              Try the React playground
            </Link>
            <StarChart />
          </div>
          <div className="w-full max-w-[26rem]">
            <SignIn
              routing="hash"
              withSignUp
              fallbackRedirectUrl={pathname}
              signUpFallbackRedirectUrl={pathname}
              appearance={{
                variables: {
                  colorBackground: "#101b31",
                  colorForeground: "#f6faff",
                  colorMuted: "#182640",
                  colorMutedForeground: "#b2c3df",
                  colorNeutral: "#ffffff",
                  colorPrimary: "#265dce",
                  colorPrimaryForeground: "#ffffff",
                  colorInput: "#091326",
                  colorInputForeground: "#ffffff",
                  colorBorder: "#344969",
                  colorRing: "#83b3ff",
                  fontFamily: "var(--font-inter)",
                  fontSize: "0.9375rem",
                  borderRadius: "0.625rem",
                },
                elements: {
                  rootBox: { width: "100%" },
                  cardBox: { width: "100%", border: "1px solid #2a3c5c" },
                  card: { paddingInline: "clamp(1rem, 6vw, 2.5rem)" },
                  socialButtonsBlockButton: {
                    minHeight: "2.75rem",
                    backgroundColor: "#f8fbff",
                    "&:hover": { backgroundColor: "#deebff" },
                  },
                  socialButtonsBlockButtonText: { color: "#13223d", fontWeight: 600 },
                  formFieldInput: { minHeight: "2.75rem", fontSize: "1rem" },
                  formButtonPrimary: { minHeight: "2.75rem" },
                  footerActionLink: { color: "#94c5ff" },
                },
              }}
            />
          </div>
        </div>
      </div>
    </main>
  );
};
