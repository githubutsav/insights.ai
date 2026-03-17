import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const BG = "#060a18";

export async function exportAsPNG(elementId, filename = "dashboard") {
  const el = document.getElementById(elementId);
  if (!el) return;
  const canvas = await html2canvas(el, {
    backgroundColor: BG,
    scale: 2,
    useCORS: true,
    logging: false,
  });
  const link = document.createElement("a");
  link.download = `${filename}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export async function exportAsPDF(elementId, filename = "dashboard") {
  const el = document.getElementById(elementId);
  if (!el) return;
  const canvas = await html2canvas(el, {
    backgroundColor: BG,
    scale: 1.5,
    useCORS: true,
    logging: false,
  });
  const imgData = canvas.toDataURL("image/png");
  const orientation = canvas.width > canvas.height ? "l" : "p";
  const pdf = new jsPDF({
    orientation,
    unit: "px",
    format: [canvas.width, canvas.height],
    hotfixes: ["px_scaling"],
  });
  pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
  pdf.save(`${filename}.pdf`);
}
