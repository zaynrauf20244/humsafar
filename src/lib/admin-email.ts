import type { Booking, User } from "./types";

export function rideReceiptSubject(booking: Booking) {
  return `HumSafar ride receipt · ${booking.pickup} → ${booking.drop}`;
}

export function rideReceiptBody(opts: {
  booking: Booking;
  passenger?: User | null;
  owner?: User | null;
  toRole: "passenger" | "owner" | "both";
}) {
  const { booking: b, passenger, owner, toRole } = opts;
  const ownerGets = Math.max(0, b.rate - b.platformFee);
  const when = (() => {
    try {
      return new Date(b.createdAt).toLocaleString();
    } catch {
      return b.createdAt;
    }
  })();

  const lines = [
    "Assalam o Alaikum,",
    "",
    "Here is your HumSafar ride receipt.",
    "",
    "—— Ride ——",
    `Booking ID: ${b.id}`,
    `Status: ${b.status}`,
    `When: ${when}`,
    `From: ${b.pickup}`,
    `To: ${b.drop}`,
    `Pickup code: ${b.pickupCode}`,
    "",
    "—— People ——",
    `Passenger: ${passenger?.name || b.passengerId} · ${passenger?.phone || "—"} · ${passenger?.email || "no email"}`,
    `Owner: ${owner?.name || b.driverId} · ${owner?.phone || "—"} · ${owner?.email || "no email"}`,
    owner?.vehicle
      ? `Vehicle: ${owner.vehicle.kind} · ${owner.vehicle.make} ${owner.vehicle.model} · ${owner.vehicle.plate}`
      : "Vehicle: —",
    "",
    "—— Money (wallet only) ——",
    `Seat fare: Rs ${b.rate}`,
    `HumSafar fee (app income): Rs ${b.platformFee}`,
    `Owner received: Rs ${ownerGets}`,
    `Payment: ${b.paymentNote === "wallet" ? "In-app wallet" : b.paymentNote}`,
    "",
    toRole === "passenger"
      ? "You paid the seat fare from your HumSafar wallet. No cash was needed."
      : toRole === "owner"
        ? "Your share was credited to your HumSafar wallet after the ride ended."
        : "Both parties settle only through the HumSafar wallet.",
    "",
    "Questions? Reply to this email or open Help in the app.",
    "",
    "— HumSafar Admin",
  ];
  return lines.join("\n");
}

export function openMailto(to: string, subject: string, body: string) {
  const href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  if (typeof window !== "undefined") {
    window.location.href = href;
  }
  return href;
}

export function dayKey(iso: string) {
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  } catch {
    return iso.slice(0, 10);
  }
}

export function todayKey() {
  return dayKey(new Date().toISOString());
}
