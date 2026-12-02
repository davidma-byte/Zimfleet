import Image from "next/image";
import Link from "next/link";
import { TruckIcon } from "@/components/Icons";
import { InstallCard } from "@/components/PwaBits";

export default function Home() {
  return <div className="home">
    <header className="home-header">
      <Link href="/" className="home-brand">
        <span className="home-brand-mark"><TruckIcon size={22} /></span>
        ZimFleet
      </Link>
      <nav className="row gap8" aria-label="Account">
        <Link className="btn" href="/login">Log in</Link>
        <Link className="btn btn-primary" href="/signup">Sign up</Link>
      </nav>
    </header>

    <main className="home-content">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-intro">
          <h1 id="home-title">Fleet dispatch and delivery tracking</h1>
          <p>Assign trucks and drivers, record trip expenses, and collect signed proof of delivery.</p>
          <div className="row wrap gap8">
            <Link className="btn btn-primary" href="/dispatch">Open dispatcher workspace</Link>
            <Link className="btn home-driver-link" href="/driver">Open driver workspace</Link>
          </div>
        </div>
        <div className="home-photo">
          <Image src="/images/freight-yard.webp" alt="" fill sizes="(max-width: 760px) 100vw, 54vw" preload />
        </div>
      </section>
      <InstallCard />
    </main>
  </div>;
}
