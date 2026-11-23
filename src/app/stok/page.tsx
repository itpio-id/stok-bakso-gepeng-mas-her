"use client";

import { Page } from "@/components/Shell";
import { StockTable } from "@/components/StockTable";

export default function StokPage() {
  return (
    <Page title="Stok Terkini" wide>
      <StockTable />
    </Page>
  );
}
