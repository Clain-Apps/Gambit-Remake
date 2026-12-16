import type { Metadata } from "next";
import { loadAppConfig } from "../configuration";
import { ThemeSwitch } from "./theme-switch";

export function generateMetadata(): Metadata {
  const { APP_NAME } = loadAppConfig();

  return {
    description: `${APP_NAME} starts as a demo of the App Framework interface elements.`,
    title: APP_NAME,
  };
}

export default function HomePage() {
  const { APP_NAME } = loadAppConfig();

  return (
    <>
      <header className="demo-header">
        <p className="demo-kicker">{APP_NAME}</p>
        <ThemeSwitch />
      </header>
      <main id="main" className="demo-main">
        <af-heading level="1">Interface demo</af-heading>
        <p>
          This starter page shows the shared App Framework elements and styles. Replace it with the
          application you want to build.
        </p>

        <af-panel>
          <af-heading level="2">Headings</af-heading>
          <af-heading level="1">Display heading</af-heading>
          <af-heading level="2">Section heading</af-heading>
          <af-heading level="3">Subsection heading</af-heading>
          <af-heading level="4">Label heading</af-heading>
        </af-panel>

        <div className="demo-grid">
          <af-panel>
            <af-heading level="3">Default panel</af-heading>
            <p>A raised surface for grouped content.</p>
          </af-panel>
          <af-panel tone="muted">
            <af-heading level="3">Muted panel</af-heading>
            <p>A quieter surface for secondary information.</p>
          </af-panel>
          <af-panel tone="accent">
            <af-heading level="3">Accent panel</af-heading>
            <p>A tinted surface for emphasis.</p>
          </af-panel>
        </div>

        <af-panel>
          <af-heading level="2">Buttons</af-heading>
          <div className="demo-actions">
            <button type="button" data-emphasis="primary">
              Primary action
            </button>
            <button type="button">Secondary action</button>
            <button type="button" data-emphasis="quiet">
              Quiet action
            </button>
            <button type="button" disabled>
              Disabled action
            </button>
          </div>
        </af-panel>

        <af-panel>
          <af-heading level="2">Form</af-heading>
          <form>
            <label>
              Name
              <input name="name" type="text" placeholder="Ada Lovelace" />
            </label>
            <label>
              Role
              <select name="role" defaultValue="editor">
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
            </label>
            <label>
              Notes
              <textarea name="notes" placeholder="A short note" />
            </label>
            <button type="submit">Save example</button>
          </form>
        </af-panel>

        <af-panel tone="muted">
          <af-heading level="2">Themes</af-heading>
          <p>
            Light and dark share the same tokens. Switch the theme above to see the derived palette
            change. A product overrides a token when it needs its own look.
          </p>
        </af-panel>
      </main>
      <footer className="demo-footer">
        <p>Replace this demo page with the application.</p>
      </footer>
    </>
  );
}
