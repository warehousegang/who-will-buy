import { pct } from "../copy";
import type { Results } from "../results";
import { Section } from "./Stub";

const n = (x: number) => x.toLocaleString("en-US");

export function Intro({ results }: { results: Results }) {
  const { meta } = results;
  return (
    <Section id="question" title="The question and the data">
      <p>
        This section shows the data we start from and the question we ask of it. A <em>model</em> is a
        program that learns patterns from past examples and uses them to guess new cases.
      </p>
      <p>
        The data has {n(meta.rows)} customers of an online store. A random third got each kind of
        email: a men's email, a women's email, or no email at all. We predict who visits the website
        in the next two weeks. {pct(meta.visit_rate)} of customers did.
      </p>
      <p>
        The emails were sent at random on purpose. When chance decides who gets what, the groups are
        alike in every other way, so a difference in visits can be blamed on the email. We also split
        the customers at random: {n(meta.split_sizes.train)} to learn from, {n(meta.split_sizes.validation)}{" "}
        to choose between models, and {n(meta.split_sizes.test)} for a final check. The data has no
        dates, so we cannot split by time.
      </p>
      <p className="plain">
        <strong>In plain English:</strong> we hide some customers from the model, then see how well it
        guesses what they did.
      </p>
      <p className="plain">
        <strong>Why it matters for a sales team:</strong> a model that knows who is likely to visit
        lets you spend email effort where it counts.
      </p>
    </Section>
  );
}
