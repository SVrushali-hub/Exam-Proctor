import { useEffect, useRef } from "react";
import renderMathInElement from "katex/contrib/auto-render";
import "katex/dist/katex.min.css";
import "../styles/mathText.css";

function MathText({ text }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const element = containerRef.current;

    if (!element) return;

    // Preserve original text and prevent HTML injection
    element.textContent = String(text ?? "");

    try {
      renderMathInElement(element, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
          { left: "$", right: "$", display: false },
        ],
        throwOnError: false,
        strict: "ignore",
        trust: false,
        maxExpand: 1000,
        maxSize: 20,
      });
    } catch (error) {
      element.textContent = String(text ?? "");
      console.error("Math rendering error:", error);
    }
  }, [text]);

  return <span ref={containerRef} className="math-text" />;
}

export default MathText;