export type Role = "owner" | "supervisor" | "dapur" | "outlet";

export type Me = {
  id: string;
  name: string;
  role: Role;
  location_id: string | null;
  email: string;
  today: string;
};

export type Location = { id: string; name: string; kind: "dapur" | "outlet"; sort: number };
export type Item = { id: number; name: string; unit: string; active: boolean; sort: number };
export type Minimum = { item_id: number; location_id: string; min_qty: number };

export type OrderStatus = "menunggu" | "disetujui" | "ditolak" | "dikirim" | "diterima" | "dibatalkan";

export type OrderKind = "minta" | "kirim";

export const KIND_LABEL: Record<OrderKind, string> = { minta: "Permintaan", kirim: "Kiriman langsung" };

export type Order = {
  id: number;
  kind: OrderKind;
  /** pengirim */
  from_id: string;
  /** penerima (outlet) */
  outlet_id: string;
  status: OrderStatus;
  biz_date: string;
  note: string | null;
  requested_by: string | null;
  requested_by_name: string | null;
  requested_at: string;
  approved_by_name: string | null;
  approved_at: string | null;
  reject_reason: string | null;
  shipped_by_name: string | null;
  shipped_at: string | null;
  received_by_name: string | null;
  received_at: string | null;
  receive_note: string | null;
  order_lines?: OrderLine[];
};

export type OrderLine = {
  order_id: number;
  item_id: number;
  qty_req: number;
  qty_acc: number | null;
  qty_sent: number | null;
  qty_recv: number | null;
};

export type TxType = "produksi" | "kirim" | "terima" | "pemakaian" | "rusak" | "retur" | "tester" | "opname";

export type Tx = {
  id: number;
  at: string;
  biz_date: string;
  location_id: string;
  item_id: number;
  qty: number;
  type: TxType;
  order_id: number | null;
  note: string | null;
  created_by_name: string | null;
};

export type Staff = {
  id: string;
  email: string;
  name: string;
  role: Role;
  location_id: string | null;
  active: boolean;
  locked: boolean;
  last_login: string | null;
};

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  supervisor: "Supervisor",
  dapur: "Staf Dapur",
  outlet: "Staf Outlet",
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  menunggu: "Menunggu ACC",
  disetujui: "Di-ACC, siap kirim",
  ditolak: "Ditolak",
  dikirim: "Dikirim",
  diterima: "Diterima",
  dibatalkan: "Dibatalkan",
};

export const TX_LABEL: Record<TxType, string> = {
  produksi: "Produksi",
  kirim: "Kirim ke outlet",
  terima: "Terima dari dapur",
  pemakaian: "Pemakaian (terjual)",
  rusak: "Rusak",
  retur: "Retur",
  tester: "Tester",
  opname: "Koreksi opname",
};

export const isBoss = (r?: Role) => r === "owner" || r === "supervisor";

export const statusTone = (s: OrderStatus) =>
  (({ menunggu: "yellow", disetujui: "blue", dikirim: "blue", diterima: "green", ditolak: "red", dibatalkan: "gray" }) as const)[s];
