import { OrderRecord } from "../types/store";

function esc(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Opens a clean, print-ready Production Work Order sheet showing the exact
 * serialized garment number(s) to stamp/label on each piece in the order.
 */
export function printWorkOrder(order: OrderRecord, productName = "THE INVERSE CREW") {
  const win = window.open("", "_blank", "width=860,height=980");
  if (!win) {
    alert("Please allow pop-ups in your browser to print the Work Order.");
    return;
  }

  const orderRef = order.orderNumber || order.id?.slice(0, 10).toUpperCase() || "ORDER";
  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString()
    : new Date().toLocaleString();

  const pieces =
    order.assignedPieces && order.assignedPieces.length > 0
      ? order.assignedPieces
      : order.items.flatMap((item) =>
          Array.from({ length: item.quantity }, () => ({
            variantId: item.variantId,
            variantName: item.variantName,
            size: item.size,
            pieceNumber: 0,
            totalForColor: 200,
          }))
        );

  const pieceRowsHtml = pieces
    .map((piece, index) => {
      const formattedNumber =
        piece.pieceNumber > 0
          ? `NO. ${String(piece.pieceNumber).padStart(3, "0")} / ${piece.totalForColor}`
          : "UNASSIGNED (PENDING PAYMENT)";

      return `
        <tr>
          <td style="text-align:center;width:44px;">
            <span class="checkbox"></span>
          </td>
          <td style="width:44px;color:#666;font-family:monospace;">#${index + 1}</td>
          <td>
            <div style="font-weight:700;font-size:13px;letter-spacing:0.04em;text-transform:uppercase;">${esc(
              productName
            )}</div>
            <div style="font-size:12px;color:#444;margin-top:2px;text-transform:uppercase;">${esc(
              piece.variantName
            )}</div>
          </td>
          <td style="text-align:center;width:76px;">
            <span class="size-box">${esc(piece.size)}</span>
          </td>
          <td style="text-align:right;width:210px;">
            <span class="serial-badge">${esc(formattedNumber)}</span>
          </td>
        </tr>
      `;
    })
    .join("");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Work Order — ${esc(orderRef)}</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 36px 40px;
        font-family: "Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #111;
        background: #fff;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        border-bottom: 2px solid #111;
        padding-bottom: 16px;
        margin-bottom: 22px;
      }
      .brand {
        font-size: 20px;
        font-weight: 800;
        letter-spacing: 0.1em;
        text-transform: uppercase;
      }
      .doc-title {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.2em;
        color: #555;
        text-transform: uppercase;
        margin-top: 4px;
      }
      .meta {
        text-align: right;
        font-size: 11px;
        line-height: 1.6;
      }
      .meta strong {
        font-family: monospace;
        font-size: 13px;
      }
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 20px;
        margin-bottom: 24px;
      }
      .box {
        border: 1px solid #d4d4d4;
        padding: 14px 16px;
      }
      .box-label {
        font-size: 9px;
        font-weight: 700;
        letter-spacing: 0.18em;
        color: #666;
        text-transform: uppercase;
        margin-bottom: 6px;
      }
      .box-content {
        font-size: 12px;
        line-height: 1.55;
      }
      .section-heading {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        margin: 0 0 10px 0;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 28px;
      }
      th {
        text-align: left;
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: #555;
        border-top: 1px solid #111;
        border-bottom: 1px solid #111;
        padding: 10px 8px;
      }
      td {
        padding: 14px 8px;
        border-bottom: 1px solid #e5e5e5;
        vertical-align: middle;
      }
      .checkbox {
        display: inline-block;
        width: 18px;
        height: 18px;
        border: 1.5px solid #111;
      }
      .size-box {
        display: inline-block;
        min-width: 40px;
        padding: 5px 10px;
        border: 1.5px solid #111;
        font-size: 14px;
        font-weight: 800;
      }
      .serial-badge {
        display: inline-block;
        background: #111;
        color: #fff;
        padding: 7px 14px;
        font-family: monospace;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 0.06em;
      }
      .signoff {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
        margin-top: 32px;
        padding-top: 18px;
        border-top: 1px dashed #999;
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: #555;
      }
      .signoff-line {
        margin-top: 26px;
        border-bottom: 1px solid #111;
      }
      .print-bar {
        margin-bottom: 20px;
        display: flex;
        justify-content: flex-end;
        gap: 10px;
      }
      .print-btn {
        background: #111;
        color: #fff;
        border: none;
        padding: 9px 18px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        cursor: pointer;
        border-radius: 999px;
      }
      @media print {
        body { padding: 12px 16px; }
        .print-bar { display: none; }
        .serial-badge {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    </style>
  </head>
  <body>
    <div class="print-bar">
      <button class="print-btn" onclick="window.print()">Print Work Order</button>
    </div>

    <div class="header">
      <div>
        <div class="brand">DIRTY ORGANICS</div>
        <div class="doc-title">Production &amp; Serialized Labeling Work Order</div>
      </div>
      <div class="meta">
        <div>ORDER: <strong>${esc(orderRef)}</strong></div>
        <div>DATE: ${esc(orderDate)}</div>
        <div>STATUS: ${esc(order.status.toUpperCase())} · TOTAL: $${esc(
          String(order.amountTotal ?? order.subtotal)
        )} USD</div>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <div class="box-label">Customer &amp; Ship To</div>
        <div class="box-content">
          <strong>${esc(order.customerName || "Customer")}</strong><br />
          ${esc(order.customerEmail || "")}<br />
          ${esc(order.shippingAddress || "Address pending")}
        </div>
      </div>
      <div class="box">
        <div class="box-label">Fulfillment &amp; Shipping</div>
        <div class="box-content">
          <div>Total Garments to Label: <strong>${pieces.length}</strong></div>
          <div>Shipping Tier: <strong>${esc(
            order.shippingTier || "Standard"
          )}</strong></div>
          <div>Carrier / Service: <strong>${esc(
            order.carrier ? `${order.carrier} ${order.service || ""}` : "Not Purchased Yet"
          )}</strong></div>
          <div>Tracking: <span style="font-family:monospace;">${esc(
            order.trackingNumber || "—"
          )}</span></div>
        </div>
      </div>
    </div>

    <p class="section-heading">Serialized Garments — Label Each Piece With Exact Number Below</p>
    <table>
      <thead>
        <tr>
          <th style="text-align:center;">Done</th>
          <th>Unit</th>
          <th>Garment &amp; Colorway</th>
          <th style="text-align:center;">Size</th>
          <th style="text-align:right;">Exact Label Number</th>
        </tr>
      </thead>
      <tbody>
        ${pieceRowsHtml}
      </tbody>
    </table>

    <div class="signoff">
      <div>Pulled By<div class="signoff-line"></div></div>
      <div>Numbered / Labeled By<div class="signoff-line"></div></div>
      <div>QC Verified By<div class="signoff-line"></div></div>
      <div>Packed &amp; Shipped By<div class="signoff-line"></div></div>
    </div>

    <script>
      window.addEventListener("load", () => {
        setTimeout(() => window.print(), 250);
      });
    </script>
  </body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
