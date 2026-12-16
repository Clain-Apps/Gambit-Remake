import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="demo-main">
      <af-heading level="1">Page not found</af-heading>
      <p>That page is not part of this application.</p>
      <p>
        <Link href="/">Back to the start</Link>
      </p>
    </main>
  );
}
