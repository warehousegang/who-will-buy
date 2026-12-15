export function Takeaways({ plain, sales }: { plain: string; sales: string }) {
  return (
    <div className="takeaways">
      <div className="card takeaway takeaway--plain">
        <p className="eyebrow">In plain English</p>
        <p>{plain}</p>
      </div>
      <div className="card takeaway takeaway--sales">
        <p className="eyebrow">Why it matters for a sales team</p>
        <p>{sales}</p>
      </div>
    </div>
  );
}
