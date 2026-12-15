import type { ReactNode } from "react";

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function Stub({ id, title }: { id: string; title: string }) {
  return (
    <Section id={id} title={title}>
      <p className="soon">Coming soon</p>
    </Section>
  );
}
