import "../styles/paragraphs.css";

/** Un texto del panel: cada línea en blanco empieza otro párrafo. */
export function Paragraphs({ text }: { text: string }) {
  return (
    <div className="paragraphs">
      {text.split(/\n{2,}/).map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}
