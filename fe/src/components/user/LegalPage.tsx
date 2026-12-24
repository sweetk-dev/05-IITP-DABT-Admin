export default function LegalPage({ title, lead, items }: { title: string; lead: string; items: Array<{ title: string; text: string }> }) {
  return (
    <div className="dc-wrap dc-narrow dc-legal">
      <h1>{title}</h1>
      <p className="dc-lead">{lead}</p>
      {items.map((item) => (
        <section key={item.title}><h2>{item.title}</h2><p>{item.text}</p></section>
      ))}
    </div>
  );
}
