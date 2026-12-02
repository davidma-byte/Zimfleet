import Link from "next/link";

export function DemoStrip() {
  return (
    <div className="strip">
      <span>ZimFleet demo · sample data only</span>
      <Link href="/">Demo home</Link>
    </div>
  );
}
