import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <section className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 border-b border-border">
        <h1 className="font-bebas text-7xl md:text-9xl tracking-wider text-primary leading-none">
          WE ARE COCKROACHES
        </h1>
        <p className="font-syne text-xl text-accent mt-4">Main Bhi Cockroach</p>
      </section>

      <section className="p-8 md:p-16 space-y-6">
        <h2 className="font-syne text-3xl font-bold">The Origin</h2>
        <blockquote className="border-l-4 border-primary pl-6 text-lg italic text-muted">
          &ldquo;Those who don&apos;t find jobs turn to media, social media, and RTI activism to attack the system.&rdquo;
          <footer className="mt-2 text-sm not-italic">— Chief Justice of India Surya Kant, May 15, 2026</footer>
        </blockquote>
        <p className="text-foreground/90 leading-relaxed">
          The remark compared India&apos;s unemployed youth to cockroaches. Within hours, the nation responded —
          not with shame, but with satire. The <strong>Cockroach Janata Party</strong> gained 55,000+ members.
          The slogan <em>&ldquo;Main Bhi Cockroach&rdquo;</em> became a movement.
        </p>
        <p className="text-foreground/90 leading-relaxed">
          <strong>iamcockroach.com</strong> is our answer: an anonymous, open-source community where developers,
          artists, RTI activists, students, and every cockroach called out by power can speak freely and build in solidarity.
        </p>
      </section>

      <section className="p-8 md:p-16 bg-surface border-y border-border">
        <h2 className="font-syne text-3xl font-bold mb-6">The Manifesto</h2>
        <ul className="space-y-4 font-syne text-2xl">
          <li className="flex items-center gap-3">
            <span className="text-primary">🪳</span> We survive.
          </li>
          <li className="flex items-center gap-3">
            <span className="text-primary">🪳</span> We question.
          </li>
          <li className="flex items-center gap-3">
            <span className="text-primary">🪳</span> We build.
          </li>
          <li className="flex items-center gap-3">
            <span className="text-accent">🪳</span> We don&apos;t need your permission.
          </li>
        </ul>
      </section>

      <section className="p-8 md:p-16 text-center space-y-6">
        <h2 className="font-syne text-3xl font-bold">Open Source</h2>
        <p className="text-muted max-w-xl mx-auto">
          Fully transparent. MIT licensed. Fork it. Self-host it. Improve it.
          The movement belongs to everyone.
        </p>
        <div className="flex gap-4 justify-center flex-wrap">
          <a href="https://github.com/iamcockroach/iamcockroach" target="_blank" rel="noopener noreferrer">
            <Button>View on GitHub</Button>
          </a>
          <Link href="/">
            <Button variant="outline">Enter the Hive</Button>
          </Link>
        </div>
      </section>

      <section className="p-8 md:p-16 border-t border-border text-center">
        <h2 className="font-syne text-2xl font-bold mb-4">Contributors</h2>
        <p className="text-muted">You could be here.</p>
        <p className="text-sm text-muted mt-2">
          <a href="https://github.com/iamcockroach/iamcockroach/blob/main/CONTRIBUTING.md" className="text-primary hover:underline">
            Read CONTRIBUTING.md
          </a>
        </p>
      </section>
    </div>
  );
}
