import type { ReactNode } from "react";
import type { JobSeeker, Profession } from "@/shared-types/game/employee";

export type Role = Profession | "Fighter";

// One plain shape for every kind of work, in the colour of the text beside it. A new profession does
// not compile until it has a symbol and a short name.
const roles: Record<Role, { shortName: string; symbol: ReactNode }> = {
  // A boxing glove.
  Fighter: {
    shortName: "Fighter",
    symbol: (
      <path d="M8 2h6a6 6 0 0 1 6 6v3a5 5 0 0 1-2 4v2H7v-3.2A6 6 0 0 1 3 8.5C3 6.5 4.4 5.5 6 6.2V4a2 2 0 0 1 2-2ZM7 19h11v3H7z" />
    ),
  },
  // Scales.
  Lawyer: {
    shortName: "Lawyer",
    symbol: (
      <path d="M11 2h2v2.5l7 1V7.5l-1 .1 3 7.4a4 4 0 0 1-8 0l3-7.7-4-.5V19h4v3H7v-3h4V6.8L7 7.3l3 7.7a4 4 0 0 1-8 0l3-7.4-1-.1v-2l7-1V2ZM6 10l-1.9 5h3.8L6 10Zm12 0-1.9 5h3.8L18 10Z" />
    ),
  },
  // A baseball bat and ball.
  Thug: {
    shortName: "Thug",
    symbol: (
      <path d="M17.5 2.2a3 3 0 0 1 4.3 4.3L10.5 16l-3.6 3 .4 1.4L5.7 22 2 18.3l1.6-1.6 1.4.4 3-3.6 9.5-11.3ZM18 15a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z" />
    ),
  },
  // A capsule, half of it empty.
  "Drug Dealer": {
    shortName: "Dealer",
    symbol: (
      <path
        fillRule="evenodd"
        d="M12.7 3.3a5.66 5.66 0 0 1 8 8l-9.4 9.4a5.66 5.66 0 0 1-8-8l9.4-9.4Zm1.5 1.5L9.5 9.5l5 5 4.7-4.7a3.5 3.5 0 0 0-5-5Z"
      />
    ),
  },
  // Binoculars.
  "Talent Scout": {
    shortName: "Scout",
    symbol: (
      <path
        fillRule="evenodd"
        d="M5 3h4v3h6V3h4l3 12.5a4.5 4.5 0 1 1-9 .5h-2a4.5 4.5 0 1 1-9-.5L5 3Zm1.5 10.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm11 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"
      />
    ),
  },
  // A hat and dark glasses.
  "Private Agent": {
    shortName: "Agent",
    symbol: (
      <path d="M8 2.5 12 4l4-1.5L18 9h4v2.5H2V9h4l2-6.5ZM3 14h18v2.5a4 4 0 0 1-8 .5h-2a4 4 0 0 1-8-.5V14Z" />
    ),
  },
  // A gun sight.
  Hitman: {
    shortName: "Hitman",
    symbol: (
      <path
        fillRule="evenodd"
        d="M11 1h2v3.1A8 8 0 0 1 19.9 11H23v2h-3.1A8 8 0 0 1 13 19.9V23h-2v-3.1A8 8 0 0 1 4.1 13H1v-2h3.1A8 8 0 0 1 11 4.1V1Zm1 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"
      />
    ),
  },
  // A megaphone.
  Promoter: {
    shortName: "Promoter",
    symbol: (
      <path d="M19 2v18l-8-4H9.5l1.5 6H7l-1.7-6H4a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3h7l8-5Zm1.5 6.5a3 3 0 0 1 0 5.5V8.5Z" />
    ),
  },
  // A dumbbell.
  Trainer: {
    shortName: "Trainer",
    symbol: <path d="M4 6h4v4.5h8V6h4v3h3v6h-3v3h-4v-4.5H8V18H4v-3H1V9h3V6Z" />,
  },
};

export function RoleSymbol({ role, className }: { role: Role; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {roles[role].symbol}
    </svg>
  );
}

export function readShortRoleName(role: Role): string {
  return roles[role].shortName;
}

export function readRole(jobSeeker: JobSeeker): Role {
  return jobSeeker.kind === "fighter" ? "Fighter" : jobSeeker.profession;
}
