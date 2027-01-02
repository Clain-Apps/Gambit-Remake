export type AccessPicture =
  | "phone"
  | "computer"
  | "security-key"
  | "password-manager"
  | "key"
  | "unknown"
  | "synced"
  | "one-place"
  | "in-use"
  | "rename";

const drawings: Record<AccessPicture, string> = {
  phone: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm3 17h2",
  computer: "M4 5h16v11H4Zm-2 14h20",
  "security-key": "M9 2h6v5H9ZM7 7h10v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2Zm5 7v.1",
  "password-manager": "M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.6 1.5A3.3 3.3 0 0 1 17 18Z",
  unknown:
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-2.5 7a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7m0 3v.1",
  key: "M11 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm0 0h10v4m-4-4v3",
  synced: "M4 12a8 8 0 0 1 14-5l2 2m0-5v5h-5m5 3a8 8 0 0 1-14 5l-2-2m0 5v-5h5",
  "one-place": "M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12Zm0-10v-4",
  "in-use": "m5 12 5 5 9-10",
  rename: "M4 20h4L19 9l-4-4L4 16Zm9-13 4 4",
};

// The words beside it say the same, so a screen reader passes it by.
export function AccessIcon({ picture }: { picture: AccessPicture }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={drawings[picture]} />
    </svg>
  );
}
