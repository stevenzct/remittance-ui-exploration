export type ReceiptRow = readonly [label: string, value: string, action?: "copy" | "date" | "chevron"];

export type ReceiptData = {
  kind: "transfer" | "exchange";
  paid: string;
  order: string;
  summary: ReceiptRow[];
  destination: ReceiptRow[];
  fees: ReceiptRow[];
  fx?: ReceiptRow[];
  deduction: ReceiptRow[];
};

const scale = 3;
const width = 375;
const font = '"Inter Variable", Inter, sans-serif';

async function loadAsset(name: string) {
  const image = new Image();
  image.src = "/assets/prototype-v1/" + (name.includes("/") ? name : "transfer/" + name);
  await image.decode();
  return image;
}

function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  return ctx;
}

async function logo() {
  const [mark, wordmark, mask, clip] = await Promise.all([
    "bida-mark.png", "bida-wordmark.svg", "bida-mask.svg", "bida-clip.svg",
  ].map(loadAsset));
  const canvas = document.createElement("canvas");
  canvas.width = 106 * scale;
  canvas.height = 56 * scale;
  const ctx = context(canvas);
  ctx.scale(scale, scale);
  // Apply the two exported Figma masks in the logo's own coordinate space.
  ctx.drawImage(wordmark, 41.018, 10.162, 67.332, 39.443);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(mask, 41.018, 14.054, 64.791, 36.898);
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(mark, 0, 0, 38.86, 56);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(clip, 0, 0, 106, 56);
  return canvas;
}

function wrap(ctx: CanvasRenderingContext2D, value: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(" ")) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (line && ctx.measureText(line + character).width > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  lines.push(line);
  return lines;
}

export async function downloadReceiptImage(receipt: ReceiptData) {
  const exchange = receipt.kind === "exchange";
  const [brand, success, divider, orderLine, rowLine, detailLine, fxDivider, fxLine] = await Promise.all([
    logo(), loadAsset(exchange ? "exchange/success.svg" : "transfer-success.svg"), loadAsset("receipt-divider.svg"),
    loadAsset("receipt-order-line.svg"), loadAsset("receipt-row-line.svg"),
    loadAsset("receipt-detail-line.svg"), loadAsset("fx-divider.svg"), loadAsset("fx-row-line.svg"),
  ]);
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  const ctx = context(canvas);

  // Measure in design pixels before sizing the bitmap. The export includes offscreen rows.
  function layout(rows: ReceiptRow[], dividers: HTMLImageElement[], inner = false) {
    const x = inner ? 44 : 30;
    const items = rows.map(([label, value, action], index) => {
      ctx.font = `500 12px ${font}`;
      const space = width - 2 * x - ctx.measureText(label).width - 6;
      ctx.font = `600 12px ${font}`;
      const lines = wrap(ctx, value, action === "date" ? 110 : space);
      return { label, lines, line: dividers[index - 1] };
    });
    const height = items.reduce((sum, item) => sum + item.lines.length * 18 + 16, -16);
    return { items, x, height };
  }

  const transfer = layout(receipt.summary, [orderLine, orderLine, orderLine, orderLine, rowLine]);
  const receiver = layout(receipt.destination, [rowLine, detailLine, rowLine, rowLine]);
  const fees = layout(receipt.fees, [orderLine, detailLine]);
  const fx = receipt.fx && layout(receipt.fx, [fxDivider, fxLine, fxLine], true);
  const deduction = layout(receipt.deduction, [rowLine, detailLine, detailLine, rowLine]);
  ctx.font = `600 24px ${font}`;
  const amount = wrap(ctx, receipt.paid, 315);
  const extra = (amount.length - 1) * 28;
  const firstHeight = 182 + extra + transfer.height + 16;
  const receiverHeight = 52 + receiver.height + 16;
  const feeHeight = 52 + fees.height + 16;
  const fxHeight = fx ? 32 + fx.height : 0;
  const paymentRowsTop = fx ? 83 + fxHeight + 23 : 52;
  const paymentHeight = paymentRowsTop + deduction.height + 16;
  const height = 119 + firstHeight + receiverHeight + feeHeight + paymentHeight + 3 * 14 + 32;

  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "middle";

  function text(value: string, x: number, y: number, size = 12, weight = 600,
    align: CanvasTextAlign = "center", color = "#000") {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function rows(group: ReturnType<typeof layout>, y: number) {
    const { x } = group;
    for (const item of group.items) {
      if (item.line) ctx.drawImage(item.line, x, y - 9, item.line.naturalWidth, 1);
      text(item.label, x, y + 9, 12, 500, "left", "#424242");
      for (const line of item.lines) {
        text(line, width - x, y + 9, 12, 600, "right");
        y += 18;
      }
      y += 16;
    }
  }

  function card(y: number, h: number, title?: string, inner = false) {
    const x = inner ? 30 : 16;
    ctx.strokeStyle = inner ? "#f0f0f0" : "#f1f1f1";
    ctx.beginPath();
    ctx.roundRect(x + .5, y + .5, width - 2 * x - 1, h - 1, 15.5);
    ctx.stroke();
    if (title) {
      text(title, 30, y + 25, 14, 600, "left");
      ctx.drawImage(divider, 30, y + 43, 315, 1);
    }
  }

  ctx.drawImage(brand, 135, 16, 106, 56);
  text(exchange ? "Exchange details" : "Transfer details", width / 2, 97.5, 16, 700);
  let y = 119;
  card(y, firstHeight);
  ctx.fillStyle = "#defff9";
  ctx.beginPath();
  ctx.arc(188, y + 56, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(success, 167.186, y + 34.167, 41.627, 43.667);
  text("Success", 188, y + 118, 14);
  ctx.letterSpacing = "-0.24px";
  amount.forEach((line, i) => text(line, 188.5, y + 141 + i * 28, 24));
  ctx.letterSpacing = "0px";
  ctx.drawImage(divider, 30, y + 173 + extra, 315, 1);
  rows(transfer, y + 182 + extra);

  y += firstHeight + 14;
  card(y, receiverHeight, exchange ? "FX info" : "Receiver info");
  rows(receiver, y + 52);
  y += receiverHeight + 14;
  card(y, feeHeight, "Fee info");
  rows(fees, y + 52);
  y += feeHeight + 14;
  card(y, paymentHeight, "Payment info");
  if (fx) {
    text("FX information", 30, y + 63, 12, 600, "left");
    card(y + 83, fxHeight, undefined, true);
    rows(fx, y + 99);
  }
  rows(deduction, y + paymentRowsTop);
  text(exchange ? "Demo exchange · No money was exchanged" : "Demo transfer · No money was sent", width / 2, height - 16, 11, 500, "center", "#555e65");

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG export failed");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Bida-${exchange ? "Exchange" : "Transfer"}-${receipt.order}.png`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
