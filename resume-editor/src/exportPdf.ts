import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { triggerDownload } from "./download";

const LETTER_RATIO = 11 / 8.5;

export async function makePdfBlob(page: HTMLElement): Promise<Blob> {
  page.classList.add("exporting");
  const active = document.activeElement;
  if (active instanceof HTMLElement) active.blur();
  await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

  try {
    const canvas = await html2canvas(page, {
      scale: 2,
      backgroundColor: "#ffffff",
      logging: false,
      useCORS: true,
      width: page.offsetWidth,
      height: page.scrollHeight,
      windowWidth: page.offsetWidth,
      scrollX: 0,
      scrollY: 0,
    });

    const pageSliceHeight = Math.round(canvas.width * LETTER_RATIO);
    const pdf = new jsPDF({ unit: "in", format: "letter", orientation: "portrait" });
    const overflow = canvas.height - pageSliceHeight;
    const pages = overflow > 8 ? Math.ceil(canvas.height / pageSliceHeight) : 1;

    for (let index = 0; index < pages; index += 1) {
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = pageSliceHeight;
      const ctx = slice.getContext("2d");
      if (!ctx) throw new Error("Could not draw the PDF page.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, slice.width, slice.height);
      const sourceY = index * pageSliceHeight;
      const sourceH = Math.min(pageSliceHeight, canvas.height - sourceY);
      ctx.drawImage(canvas, 0, sourceY, canvas.width, sourceH, 0, 0, canvas.width, sourceH);
      if (index > 0) pdf.addPage();
      pdf.addImage(slice.toDataURL("image/png"), "PNG", 0, 0, 8.5, 11, undefined, "FAST");
    }

    return pdf.output("blob");
  } finally {
    page.classList.remove("exporting");
  }
}

export async function downloadPdf(page: HTMLElement, fileBase: string) {
  const blob = await makePdfBlob(page);
  triggerDownload(blob, `${fileBase}.pdf`);
}
