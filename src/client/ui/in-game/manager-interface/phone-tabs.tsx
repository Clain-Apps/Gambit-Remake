import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";

type PhoneRoute = "activity" | "contacts";

const phoneRoutes: { name: PhoneRoute; label: string }[] = [
  { name: "activity", label: "Activity" },
  { name: "contacts", label: "Contacts" },
];

// The phone's two routes. On the desk neither is open yet; on the phone itself one is.
export function PhoneTabs({ currentRoute }: { currentRoute?: PhoneRoute }) {
  const { openPage } = useOffice();

  return (
    <div className={styles.phoneTabs} role="group" aria-label="Phone">
      {phoneRoutes.map(({ name, label }) => (
        <button
          key={name}
          type="button"
          className={styles.phoneTab}
          aria-current={name === currentRoute ? "page" : undefined}
          onClick={() => {
            if (name !== currentRoute) openPage({ name });
          }}
        >
          <PhoneTabIcon route={name} />
          {label}
        </button>
      ))}
    </div>
  );
}

function PhoneTabIcon({ route }: { route: PhoneRoute }) {
  return (
    <svg className={styles.phoneTabIcon} viewBox="0 0 24 24" aria-hidden="true">
      {route === "activity" ? (
        <path d="M2 12h5l2-6 4 12 3-9 2 3h4" fill="none" stroke="currentColor" strokeWidth="2" />
      ) : (
        <path
          d="M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM1 20c0-3.5 3-6 7-6s7 2.5 7 6H1Zm15.5 0c0-2.2-.8-4.1-2.2-5.4.6-.2 1.1-.3 1.7-.3 3.6 0 6 2.3 6 5.7h-5.5Z"
          fill="currentColor"
        />
      )}
    </svg>
  );
}
