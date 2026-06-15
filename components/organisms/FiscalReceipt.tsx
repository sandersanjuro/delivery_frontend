"use client";

import type { Order } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";

const STORE_INFO = {
  name: "BEBIDAJÁ DELIVERY",
  cnpj: "00.000.000/0001-00",
  ie: "000.000.000.000",
  address: "Rua das Bebidas, 123 - Centro",
  city: "São Paulo - SP",
  phone: "(11) 99999-9999",
};

export function FiscalReceipt({ order }: { order: Order }) {
  const line = "─".repeat(32);
  const doubleLine = "═".repeat(32);

  return (
    <div className="receipt-print hidden">
      <div
        style={{
          width: "80mm",
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: "12px",
          lineHeight: "1.4",
          color: "#000",
          background: "#fff",
          padding: "4mm",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "8px" }}>
          <div style={{ fontSize: "16px", fontWeight: "bold" }}>
            {STORE_INFO.name}
          </div>
          <div>CNPJ: {STORE_INFO.cnpj}</div>
          <div>IE: {STORE_INFO.ie}</div>
          <div>{STORE_INFO.address}</div>
          <div>{STORE_INFO.city}</div>
          <div>Tel: {STORE_INFO.phone}</div>
        </div>

        <div style={{ textAlign: "center" }}>{doubleLine}</div>
        <div style={{ textAlign: "center", fontWeight: "bold", margin: "4px 0" }}>
          CUPOM NÃO FISCAL
        </div>
        <div style={{ textAlign: "center" }}>{doubleLine}</div>

        <div style={{ margin: "8px 0" }}>
          <div>PEDIDO: {order.order_number}</div>
          <div>DATA: {formatDate(order.created_at)}</div>
          <div>TIPO: {order.delivery_type_label}</div>
          <div>STATUS: {order.status_label}</div>
        </div>

        <div>{line}</div>
        <div style={{ fontWeight: "bold", margin: "4px 0" }}>CLIENTE</div>
        {order.delivery_type !== "counter" ? (
          <>
            <div>Nome: {order.customer_name}</div>
            <div>Tel: {order.customer_phone}</div>
            {order.address_full && <div>End: {order.address_full}</div>}
          </>
        ) : (
          <div>Venda no balcão</div>
        )}

        <div style={{ margin: "8px 0" }}>{line}</div>
        <div style={{ fontWeight: "bold", margin: "4px 0" }}>ITENS</div>

        <table style={{ width: "100%", fontSize: "11px", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left" }}>DESCRIÇÃO</th>
              <th style={{ textAlign: "center" }}>QTD</th>
              <th style={{ textAlign: "right" }}>VL.UN</th>
              <th style={{ textAlign: "right" }}>TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td style={{ paddingTop: "4px" }}>
                  {item.product_name}
                  {item.barcode && (
                    <div style={{ fontSize: "9px" }}>EAN: {item.barcode}</div>
                  )}
                </td>
                <td style={{ textAlign: "center", paddingTop: "4px" }}>
                  {item.quantity}
                </td>
                <td style={{ textAlign: "right", paddingTop: "4px" }}>
                  {item.unit_price.toFixed(2)}
                </td>
                <td style={{ textAlign: "right", paddingTop: "4px" }}>
                  {item.subtotal.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ margin: "8px 0" }}>{line}</div>

        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Subtotal:</span>
          <span>{formatCurrency(order.subtotal)}</span>
        </div>
        {order.delivery_fee > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Taxa entrega:</span>
            <span>{formatCurrency(order.delivery_fee)}</span>
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontWeight: "bold",
            fontSize: "14px",
            margin: "4px 0",
          }}
        >
          <span>TOTAL:</span>
          <span>{formatCurrency(order.total)}</span>
        </div>

        {order.payment_method_label && (
          <>
            <div>{line}</div>
            <div style={{ margin: "4px 0" }}>
              <div>PAGAMENTO: {order.payment_method_label}</div>
              {order.amount_paid != null && order.amount_paid > 0 && (
                <div>Recebido: {formatCurrency(order.amount_paid)}</div>
              )}
              {order.change_amount != null && order.change_amount > 0 && (
                <div>Troco: {formatCurrency(order.change_amount)}</div>
              )}
            </div>
          </>
        )}

        {order.notes && (
          <>
            <div>{line}</div>
            <div style={{ margin: "4px 0" }}>
              <div style={{ fontWeight: "bold" }}>OBS:</div>
              <div>{order.notes}</div>
            </div>
          </>
        )}

        <div style={{ margin: "8px 0" }}>{doubleLine}</div>
        <div style={{ textAlign: "center", fontSize: "10px" }}>
          <div>DOCUMENTO AUXILIAR DE VENDA</div>
          <div>NÃO É DOCUMENTO FISCAL</div>
          <div style={{ marginTop: "8px" }}>
            Obrigado pela preferência!
          </div>
          <div>Beba com moderação 🍺</div>
        </div>
        <div style={{ margin: "8px 0" }}>{doubleLine}</div>
        <div style={{ textAlign: "center", fontSize: "9px" }}>
          {new Date().toLocaleString("pt-BR")}
        </div>
      </div>
    </div>
  );
}

export function printReceipt(order: Order) {
  const receiptEl = document.querySelector(".receipt-print");
  if (!receiptEl) return;

  receiptEl.classList.remove("hidden");
  window.print();
  receiptEl.classList.add("hidden");
}
