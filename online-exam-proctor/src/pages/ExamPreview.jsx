import { API_URL } from "../config";

import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import "../styles/exam.css";
// import { jsPDF } from "jspdf";
import MathText from "../components/MathText";
// import html2canvas from "html2canvas";
import renderMathInElement from "katex/contrib/auto-render";
function ExamPreview() {

  const { id } = useParams();
  const navigate = useNavigate();

const [exam, setExam] = useState(null);
const [loading, setLoading] = useState(true);

const [downloading, setDownloading] = useState(false);
const downloadingRef = useRef(false);

  useEffect(() => {

    const fetchExam = async () => {

      try {

        const token = localStorage.getItem("token");

        const res = await fetch(
          `${API_URL}/api/exams/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await res.json();

        setExam(data);
        setLoading(false);

      } catch (err) {

        console.log("Exam preview error:", err);
        setLoading(false);

      }

    };

    fetchExam();

  }, [id]);

  if (loading) return <p>Loading exam...</p>;
  if (!exam) return <p>Exam not found</p>;
  const headerImageUrl = exam.headerImage
    ? /^https?:\/\//i.test(exam.headerImage)
      ? exam.headerImage
      : `${API_URL}/${exam.headerImage.replace(/^\/+/, "")}`
    : null;

  const totalMarks =
    exam.questions?.reduce((sum, q) => sum + (q.marks || 0), 0) || 0;


const downloadPDF = async () => {
  if (downloadingRef.current) return;

  downloadingRef.current = true;
  setDownloading(true);

  try {
    const [
      { jsPDF },
      { default: html2canvas },
    ] = await Promise.all([
      import("jspdf"),
      import("html2canvas"),
    ]);

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pageWidth = 210;
      const pageHeight = 297;

      const scale = 6;
      const margin = 18 * scale;
      const width = pageWidth * scale;
      const height = pageHeight * scale;

      const contentWidth = width - margin * 2;
      const bottomLimit = height - 25 * scale;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");

      const fontFamily =
        '"Cambria Math", "Segoe UI Symbol", Arial, sans-serif';

      let y = margin;
      let pageNumber = 1;

      const setFont = (size = 12, bold = false) => {
        ctx.font =
          `${bold ? "bold" : "normal"} ` +
          `${size * scale * 0.3528}px ${fontFamily}`;

        ctx.fillStyle = "#000000";
        ctx.textBaseline = "top";
      };

      const clearPage = () => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#000000";
        y = margin;
      };

      const savePage = () => {
        setFont(10);

        ctx.textAlign = "center";

        ctx.fillText(
          `Page ${pageNumber}`,
          width / 2,
          height - 14 * scale
        );

        ctx.textAlign = "left";

        if (pageNumber > 1) {
          doc.addPage();
        }

        doc.addImage(
          canvas.toDataURL("image/png"),
          "PNG",
          0,
          0,
          pageWidth,
          pageHeight,
          undefined,
          "FAST"
        );

        pageNumber++;
      };

      const ensureSpace = (requiredHeight) => {
        if (y + requiredHeight > bottomLimit) {
          savePage();
          clearPage();
        }
      };

      // Wrap long text and mathematical expressions
      const wrapText = (text, maxWidth) => {
        const lines = [];

        String(text ?? "")
          .split("\n")
          .forEach((paragraph) => {
            const words = paragraph.split(/\s+/);
            let line = "";

            words.forEach((word) => {
              const testLine = line
                ? `${line} ${word}`
                : word;

              if (
                ctx.measureText(testLine).width <= maxWidth
              ) {
                line = testLine;
                return;
              }

              if (line) {
                lines.push(line);
                line = "";
              }

              // Handle very long mathematical expressions
              if (
                ctx.measureText(word).width > maxWidth
              ) {
                let part = "";

                for (const char of word) {
                  if (
                    ctx.measureText(part + char).width >
                    maxWidth
                  ) {
                    if (part) lines.push(part);
                    part = char;
                  } else {
                    part += char;
                  }
                }

                line = part;
              } else {
                line = word;
              }
            });

            lines.push(line);
          });

        return lines;
      };

      const writeText = (
        text,
        {
          size = 12,
          bold = false,
          indent = 0,
          align = "left",
          spacing = 6,
        } = {}
      ) => {
        setFont(size, bold);

        const availableWidth =
          contentWidth - indent * scale;

        const lines = wrapText(text, availableWidth);

        const lineHeight =
          size * scale * 0.3528 * 1.5;

        for (const line of lines) {
          ensureSpace(lineHeight);

          setFont(size, bold);
          ctx.textAlign = align;

          const x =
            align === "center"
              ? width / 2
              : margin + indent * scale;

          ctx.fillText(line, x, y);

          y += lineHeight;
        }

        ctx.textAlign = "left";
        y += spacing * scale;
      };
const renderMathBlock = async (
  text,
  {
    size = 12,
    bold = false,
    indent = 0,
  } = {}
) => {
  const renderScale = 2;

  const block = document.createElement("div");

  const availableWidth =
    contentWidth - indent * scale;

  Object.assign(block.style, {
    position: "fixed",
    left: "-10000px",
    top: "0",
    width: `${availableWidth / renderScale}px`,
    boxSizing: "border-box",
    backgroundColor: "#ffffff",
    color: "#000000",
    fontFamily: '"Times New Roman", serif',
    fontSize: `${size * scale * 0.3528 / renderScale}px`,
    fontWeight: bold ? "700" : "400",
    lineHeight: "1.7",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    padding: "2px 0",
    textAlign: "left",
  });

  block.textContent = String(text ?? "");

  document.body.appendChild(block);

  try {
    renderMathInElement(block, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false },
        { left: "$", right: "$", display: false },
      ],
      throwOnError: false,
      strict: "ignore",
      trust: false,
      output: "html",
      maxExpand: 1000,
      maxSize: 20,
    });

    await document.fonts.ready;

    const captureWidth = Math.ceil(
      Math.max(block.offsetWidth, block.scrollWidth)
    );

    const captureHeight = Math.ceil(
      Math.max(block.offsetHeight, block.scrollHeight)
    );

    const renderedCanvas = await html2canvas(block, {
      scale: renderScale,
      backgroundColor: "#ffffff",
      logging: false,
      useCORS: true,
      width: captureWidth,
      height: captureHeight,
    });

    const ratio = Math.min(
      1,
      availableWidth / renderedCanvas.width,
      (bottomLimit - margin) / renderedCanvas.height
    );

    return {
      canvas: renderedCanvas,
      width: renderedCanvas.width * ratio,
      height: renderedCanvas.height * ratio,
      indent,
    };

  } finally {
    block.remove();
  }
};

const drawMathBlock = (block, spacing = 3) => {
  ensureSpace(block.height);

  ctx.drawImage(
    block.canvas,
    margin + block.indent * scale,
    y,
    block.width,
    block.height
  );

  y += block.height + spacing * scale;
};
      clearPage();

      /* =============================
         UNIVERSITY HEADER
      ============================= */

      if (headerImageUrl) {
        try {
          const img = new Image();
          img.crossOrigin = "Anonymous";

          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = headerImageUrl;
          });

          const maxImageWidth = contentWidth;
          const maxImageHeight = 40 * scale;

          const ratio = Math.min(
            maxImageWidth / img.naturalWidth,
            maxImageHeight / img.naturalHeight
          );

          const imageWidth =
            img.naturalWidth * ratio;

          const imageHeight =
            img.naturalHeight * ratio;

          ctx.drawImage(
            img,
            (width - imageWidth) / 2,
            y,
            imageWidth,
            imageHeight
          );

          y += imageHeight + 8 * scale;

        } catch (error) {
          console.error(
            "University header loading failed:",
            error
          );
        }
      }

      /* =============================
         EXAM TITLE
      ============================= */

      writeText(exam.title, {
        size: 18,
        bold: true,
        align: "center",
        spacing: 5,
      });

      /* =============================
         EXAM INFORMATION
      ============================= */

      const totalMarks = exam.questions.reduce(
        (sum, q) => sum + Number(q.marks || 0),
        0
      );

      const typeLabel =
        exam.type === "quiz"
          ? "Quiz"
          : "Descriptive";

      writeText(
        `Duration: ${exam.duration} minutes`,
        {
          size: 11,
          align: "center",
          spacing: 1,
        }
      );

      writeText(
        `Type: ${typeLabel}     |     Total Marks: ${totalMarks}`,
        {
          size: 11,
          bold: true,
          align: "center",
          spacing: 4,
        }
      );

      ctx.strokeStyle = "#555555";
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(margin, y);
      ctx.lineTo(width - margin, y);
      ctx.stroke();

      y += 7 * scale;

      /* =============================
         QUESTIONS
      ============================= */

      for (const [index, q] of exam.questions.entries()) {

  const questionText =
    `${index + 1}. ${q.question} (${q.marks} marks)`;

  // Render question with mathematical expressions
  const questionBlock = await renderMathBlock(
    questionText,
    {
      size: 12,
      bold: true,
    }
  );

  const optionBlocks = [];

  // Render quiz options
  if (exam.type === "quiz") {
    for (const [i, option] of (q.options || []).entries()) {

      const optionBlock = await renderMathBlock(
        `${String.fromCharCode(65 + i)}. ${option}`,
        {
          size: 11,
          indent: 5,
        }
      );

      optionBlocks.push(optionBlock);
    }
  }

  // Calculate descriptive answer space
  const answerHeight =
    exam.type === "descriptive"
      ? Math.min(
          60,
          Math.max(20, Number(q.marks || 1) * 4)
        ) * scale
      : 0;

  // Calculate required space for the complete question
  let requiredHeight =
    questionBlock.height + 3 * scale;

  for (const optionBlock of optionBlocks) {
    requiredHeight +=
      optionBlock.height + 2 * scale;
  }

  if (exam.type === "descriptive") {
    requiredHeight += answerHeight + 4 * scale;
  }

  requiredHeight += 5 * scale;

  // Keep complete questions together where possible
  if (requiredHeight <= bottomLimit - margin) {
    ensureSpace(requiredHeight);
  }

  // Draw question
  drawMathBlock(questionBlock, 3);

  // Draw quiz options
  if (exam.type === "quiz") {
    for (const optionBlock of optionBlocks) {
      drawMathBlock(optionBlock, 2);
    }
  }

  // Descriptive answer box
  if (exam.type === "descriptive") {

    ensureSpace(answerHeight + 4 * scale);

    ctx.strokeStyle = "#aaaaaa";
    ctx.lineWidth = 1;

    ctx.strokeRect(
      margin,
      y,
      contentWidth,
      answerHeight
    );

    // Answer writing lines
    for (
      let lineY = y + 8 * scale;
      lineY < y + answerHeight;
      lineY += 8 * scale
    ) {
      ctx.beginPath();

      ctx.moveTo(
        margin + 4 * scale,
        lineY
      );

      ctx.lineTo(
        width - margin - 4 * scale,
        lineY
      );

      ctx.stroke();
    }

    y += answerHeight + 4 * scale;
  }

  y += 5 * scale;
}
      /* =============================
         SAVE PDF
      ============================= */

      savePage();

      const safeTitle = String(
        exam.title || "Question Paper"
      ).replace(/[<>:"/\\|?*]/g, "_");

      doc.save(`${safeTitle}.pdf`);

    } catch (error) {
  console.error("PDF generation failed:", error);
  alert("Unable to download question paper.");
} finally {
  downloadingRef.current = false;
  setDownloading(false);
}
};
  return (

    <div className="paper-container">

      {/* UNIVERSITY HEADER */}

      {exam.headerImage && (

        <div className="paper-header">

          <img
            src={headerImageUrl}
            alt="University Header"
            onError={(e) => {
              console.error("Header image failed:", headerImageUrl);
              e.currentTarget.style.display = "none";
            }}
          />

        </div>

      )}
      <button
  className="download-btn"
  onClick={downloadPDF}
  disabled={downloading}
>
  {downloading
    ? "Generating PDF..."
    : "Download Question Paper"}
</button>

      {/* EXAM TITLE */}

      <div className="paper-title">

        <h1>{exam.title}</h1>

      </div>

      {/* EXAM INFO */}

      <div className="paper-info">

        <span>Duration: {exam.duration} minutes</span>
        <span>Type: {exam.type}</span>
        <span>Total Marks: {totalMarks}</span>

      </div>

      <hr />

      {/* QUESTIONS */}

      <div className="paper-questions">

        {exam.questions?.map((q, index) => (

          <div key={index} className="paper-question">

            <h3>
              {index + 1}. <MathText text={q.question} />
              <span className="marks"> ({q.marks} marks)</span>
            </h3>

            {/* QUIZ */}

            {exam.type === "quiz" && (

              <ul className="options">

                {q.options?.map((opt, i) => (

                  <li key={i}>
                    {String.fromCharCode(65 + i)}. <MathText text={opt} />

                    {q.correctAnswer === i && (
                      <span className="correct"> ✓</span>
                    )}

                  </li>

                ))}

              </ul>

            )}

            {/* DESCRIPTIVE */}

            {exam.type === "descriptive" && (

              <textarea
                className="answer-box"
                placeholder="Student will write answer here"
                disabled
              />

            )}

          </div>

        ))}

      </div>

      <button
        className="back-btn"
        onClick={() => navigate(-1)}
      >
        Back
      </button>

    </div>

  );

}

export default ExamPreview;
