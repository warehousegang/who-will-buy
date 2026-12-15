import { pct } from "../copy";
import type { Results } from "../results";
import { Takeaways } from "../Takeaways";
import { Section } from "./Stub";

const n = (x: number) => x.toLocaleString("en-US");

export function Intro({ results }: { results: Results }) {
  const { meta } = results;
  const { train, validation, test } = meta.split_sizes;
  const tiles: [number, string][] = [
    [train, "to learn from"],
    [validation, "to choose a model"],
    [test, "for the final check"],
  ];
  return (
    <Section id="question" title="The question and the data">
      <p className="lede">
        I set out to predict which customers visit a store's website after a marketing email, and to
        check every step the way I would before trusting a model in production. A <em>model</em> is a
        program that learns patterns from past examples and uses them to guess new cases.
      </p>
      <p>
        The data has {n(meta.rows)} customers of an online store. A random third got each kind of
        email: a men's email, a women's email, or no email at all. I predict who visits the website
        in the next two weeks. {pct(meta.visit_rate)} of customers did.
      </p>
      <p>
        The emails were sent at random on purpose. When chance decides who gets what, the groups are
        alike in every other way, so a difference in visits can be blamed on the email. I split the
        customers at random into three groups. The data has no dates, so I can't split by time.
      </p>
      <div className="stat-grid">
        {tiles.map(([value, label]) => (
          <div className="stat" key={label}>
            <span className="stat-value">{n(value)}</span>
            <span className="stat-label">{label}</span>
          </div>
        ))}
      </div>
      <Takeaways
        plain="I hide some customers from the model, then see how well it guesses what they did."
        sales="A model that knows who is likely to visit lets you spend email effort where it counts."
      />
    </Section>
  );
}
