import type { Booking, User, WalletTx } from "./types";
import { dayKey } from "./admin-email";

export function addDays(isoDay: string, delta: number) {
  const [y, m, d] = isoDay.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return dayKey(dt.toISOString());
}

export function lastNDays(n: number, end = dayKey(new Date().toISOString())) {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) days.push(addDays(end, -i));
  return days;
}

export function incomeByDay(bookings: Booking[], days: string[]) {
  return days.map((day) => {
    const rows = bookings.filter(
      (b) => b.status === "completed" && dayKey(b.createdAt) === day
    );
    const fees = rows.reduce((s, b) => s + b.platformFee, 0);
    const volume = rows.reduce((s, b) => s + b.rate, 0);
    return {
      day,
      rides: rows.length,
      fees,
      volume,
      ownerNet: volume - fees,
    };
  });
}

export function bookingStatusCounts(bookings: Booking[]) {
  const counts: Record<string, number> = {};
  for (const b of bookings) {
    counts[b.status] = (counts[b.status] || 0) + 1;
  }
  return counts;
}

export function topEarners(bookings: Booking[], users: User[], limit = 5) {
  const map = new Map<string, { fees: number; net: number; rides: number }>();
  for (const b of bookings.filter((x) => x.status === "completed")) {
    const cur = map.get(b.driverId) || { fees: 0, net: 0, rides: 0 };
    cur.fees += b.platformFee;
    cur.net += Math.max(0, b.rate - b.platformFee);
    cur.rides += 1;
    map.set(b.driverId, cur);
  }
  return [...map.entries()]
    .map(([id, stats]) => ({
      user: users.find((u) => u.id === id),
      id,
      ...stats,
    }))
    .sort((a, b) => b.net - a.net)
    .slice(0, limit);
}

export function recentActivity(opts: {
  bookings: Booking[];
  walletTx: WalletTx[];
  users: User[];
  limit?: number;
}) {
  const { bookings, walletTx, users, limit = 12 } = opts;
  const name = (id: string) => users.find((u) => u.id === id)?.name || id;
  const items: { at: string; title: string; detail: string }[] = [];

  for (const b of bookings) {
    items.push({
      at: b.createdAt,
      title: `Ride ${b.status}`,
      detail: `${b.pickup} → ${b.drop} · ${name(b.passengerId)} / ${name(b.driverId)} · Rs ${b.rate}`,
    });
  }
  for (const tx of walletTx) {
    items.push({
      at: tx.createdAt,
      title: `Wallet ${tx.type}`,
      detail: `${name(tx.userId)} · ${tx.amount > 0 ? "+" : ""}${tx.amount} · ${tx.note}`,
    });
  }
  return items
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, limit);
}

export function downloadCsv(filename: string, rows: string[][]) {
  const escape = (cell: string) => {
    if (/[",\n]/.test(cell)) return `"${cell.replace(/"/g, '""')}"`;
    return cell;
  };
  const csv = rows.map((r) => r.map((c) => escape(String(c))).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function usersToCsv(users: User[]) {
  const header = [
    "id",
    "name",
    "phone",
    "email",
    "cnic",
    "role",
    "gender",
    "age",
    "cnicStatus",
    "vehicle",
    "plate",
    "wallet",
    "banned",
    "rating",
  ];
  const rows = users
    .filter((u) => u.role !== "admin")
    .map((u) => [
      u.id,
      u.name,
      u.phone,
      u.email || "",
      u.cnic,
      u.role,
      u.gender,
      String(u.age ?? ""),
      u.cnicStatus,
      u.vehicle?.kind || "",
      u.vehicle?.plate || "",
      String(u.walletBalance),
      u.banned ? "yes" : "no",
      String(u.rating),
    ]);
  return [header, ...rows];
}

export function bookingsToCsv(
  bookings: Booking[],
  users: User[]
) {
  const name = (id: string) => users.find((u) => u.id === id)?.name || id;
  const email = (id: string) => users.find((u) => u.id === id)?.email || "";
  const header = [
    "id",
    "status",
    "createdAt",
    "pickup",
    "drop",
    "passenger",
    "passengerEmail",
    "owner",
    "ownerEmail",
    "rate",
    "platformFee",
    "ownerNet",
    "payment",
    "pickupCode",
  ];
  const rows = bookings.map((b) => [
    b.id,
    b.status,
    b.createdAt,
    b.pickup,
    b.drop,
    name(b.passengerId),
    email(b.passengerId),
    name(b.driverId),
    email(b.driverId),
    String(b.rate),
    String(b.platformFee),
    String(Math.max(0, b.rate - b.platformFee)),
    b.paymentNote,
    b.pickupCode,
  ]);
  return [header, ...rows];
}
