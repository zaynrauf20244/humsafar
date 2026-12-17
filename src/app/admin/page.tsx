"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, useToast } from "@/components/ui";
import {
  bookingStatusCounts,
  bookingsToCsv,
  downloadCsv,
  incomeByDay,
  lastNDays,
  recentActivity,
  topEarners,
  usersToCsv,
} from "@/lib/admin-analytics";
import {
  dayKey,
  openMailto,
  rideReceiptBody,
  rideReceiptSubject,
  todayKey,
} from "@/lib/admin-email";
import { useI18n } from "@/lib/i18n";
import {
  ADMIN_PHONE,
  DEMO_OTP,
  formatCnic,
  normalizeCnic,
} from "@/lib/seed";
import { personaLabel, vehicleKindOf, vehicleVerifyStatus } from "@/lib/roles";
import { useHumSafar } from "@/lib/store";
import type { Booking, BookingStatus, User } from "@/lib/types";

const ADMIN_CNIC = "0000000000000";

function roleLabel(u: Pick<User, "role" | "vehicle" | "preferredVehicleKind">) {
  return personaLabel(u.role, vehicleKindOf(u));
}

export default function AdminPage() {
  const {
    me,
    users,
    bookings,
    complaints,
    sosAlerts,
    walletTx,
    settings,
    adminStepOk,
    setAdminStepOk,
    setCnicStatus,
    setVehicleStatus,
    resolveComplaint,
    setSettings,
    banUser,
    unblockUser,
    adjustWallet,
    updateUser,
    requestOtp,
    verifyOtp,
    logout,
    closeSos,
    hydrated,
  } = useHumSafar();
  const { t } = useI18n();
  const { show } = useToast();
  const [stepCode, setStepCode] = useState("");
  const [tab, setTab] = useState<
    | "dash"
    | "analytics"
    | "verify"
    | "users"
    | "income"
    | "rides"
    | "email"
    | "sos"
    | "settings"
  >("dash");
  const [rejectReason, setRejectReason] = useState("");
  const [adjUser, setAdjUser] = useState("");
  const [adjAmt, setAdjAmt] = useState(100);
  const [adjNote, setAdjNote] = useState("Admin top-up");
  const [userQuery, setUserQuery] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<
    "all" | "passenger" | "driver" | "both"
  >("all");
  const [userCnicFilter, setUserCnicFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [rideStatusFilter, setRideStatusFilter] = useState<"all" | BookingStatus>(
    "all"
  );
  const [chartDays, setChartDays] = useState<7 | 14 | 30>(7);
  const [emailBookingId, setEmailBookingId] = useState("");
  const [emailTo, setEmailTo] = useState("");
  const [emailRole, setEmailRole] = useState<"passenger" | "owner" | "both">(
    "passenger"
  );
  const [emailLog, setEmailLog] = useState<
    { at: string; to: string; subject: string; bookingId: string }[]
  >([]);
  const [editEmailUserId, setEditEmailUserId] = useState("");
  const [editEmailValue, setEditEmailValue] = useState("");

  const [phone, setPhone] = useState(ADMIN_PHONE);
  const [cnic, setCnic] = useState(ADMIN_CNIC);
  const [otp, setOtp] = useState("");
  const [authStep, setAuthStep] = useState<"details" | "otp">("details");
  const [authError, setAuthError] = useState("");

  if (!hydrated) {
    return (
      <main className="page">
        <p className="text-muted">Loading…</p>
      </main>
    );
  }

  if (!me || me.role !== "admin") {
    function sendAdminOtp(nextPhone = phone, nextCnic = cnic) {
      setAuthError("");
      if (me && me.role !== "admin") {
        logout();
      }
      setPhone(nextPhone);
      setCnic(nextCnic);
      const res = requestOtp(nextPhone, { intent: "signin", cnic: nextCnic });
      if (!res.ok) {
        setAuthError(
          res.error === "cnicMismatch"
            ? "CNIC doesn’t match admin account"
            : res.error === "noAccount"
              ? "Admin account missing — run npm run seed:live"
              : res.error || "Could not send code"
        );
        return;
      }
      setAuthStep("otp");
      setOtp(DEMO_OTP);
    }

    function verifyAdminOtp() {
      setAuthError("");
      const res = verifyOtp(otp.trim());
      if (!res.ok) {
        setAuthError("OTP wrong or expired");
        return;
      }
      show("Admin signed in — enter 2-step code");
    }

    return (
      <main className="auth-shell">
        <Card className="auth-card max-w-md space-y-4">
          <div>
            <p className="label-caps">HumSafar</p>
            <h1 className="font-display text-26 font-bold">Admin login</h1>
            <p className="mt-1 text-14 text-muted">
              Staff only. Phone + CNIC + OTP, then a second code.
            </p>
          </div>

          {me && me.role !== "admin" ? (
            <p className="rounded-xl bg-red-soft p-3 text-14 text-red">
              You’re signed in as {me.name} ({roleLabel(me)}). Sign out to use
              admin.
            </p>
          ) : null}

          {authStep === "details" ? (
            <>
              <label className="block">
                <span className="field-label">Phone</span>
                <input
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03000000000"
                />
              </label>
              <label className="block">
                <span className="field-label">CNIC</span>
                <input
                  className="input tracking-wide"
                  value={formatCnic(cnic)}
                  onChange={(e) => setCnic(normalizeCnic(e.target.value))}
                  placeholder="00000-0000000-0"
                />
              </label>
              {authError ? (
                <p className="text-14 font-semibold text-red">{authError}</p>
              ) : null}
              <Button
                className="w-full"
                onClick={() => sendAdminOtp()}
              >
                {me && me.role !== "admin" ? "Sign out & send code" : "Send code"}
              </Button>
              <button
                type="button"
                className="w-full text-14 font-semibold text-teal"
                onClick={() => sendAdminOtp(ADMIN_PHONE, ADMIN_CNIC)}
              >
                Use demo admin
              </button>
            </>
          ) : (
            <>
              <label className="block">
                <span className="field-label">OTP</span>
                <input
                  className="input text-center tracking-[0.35em] text-26"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  autoFocus
                />
              </label>
              <p className="text-12 text-muted">Demo OTP {DEMO_OTP}</p>
              {authError ? (
                <p className="text-14 font-semibold text-red">{authError}</p>
              ) : null}
              <Button
                className="w-full"
                onClick={verifyAdminOtp}
                disabled={otp.length < 6}
              >
                Continue
              </Button>
              <button
                type="button"
                className="w-full text-14 font-semibold text-muted"
                onClick={() => setAuthStep("details")}
              >
                Back
              </button>
            </>
          )}

          <Link href="/login" className="block text-center text-14 text-muted">
            ← Back to app login
          </Link>
        </Card>
      </main>
    );
  }

  if (!adminStepOk) {
    return (
      <main className="auth-shell">
        <Card className="auth-card space-y-4">
          <h1 className="font-display text-26 font-bold">2-step admin</h1>
          <p className="text-14 text-muted">
            Extra code: <strong>999999</strong> (demo).
          </p>
          <input
            className="input tracking-widest"
            value={stepCode}
            onChange={(e) => setStepCode(e.target.value)}
            placeholder="999999"
            autoFocus
          />
          <Button
            className="w-full"
            onClick={() => {
              if (stepCode === "999999") {
                setAdminStepOk(true);
                show("Admin unlocked");
              } else show("Wrong code");
            }}
          >
            Enter panel
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => logout()}>
            Sign out
          </Button>
        </Card>
      </main>
    );
  }

  const pendingCnic = users.filter(
    (u) => u.role !== "admin" && u.cnicStatus === "pending"
  );
  const pendingVehicles = users.filter(
    (u) =>
      u.role !== "admin" &&
      u.vehicle &&
      (u.vehicle.status ?? "approved") === "pending"
  );
  const pending = pendingCnic.length + pendingVehicles.length;
  const completed = bookings.filter((b) => b.status === "completed");
  const feeTotal = completed.reduce((s, b) => s + b.platformFee, 0);
  const liveSos = sosAlerts.filter((s) => s.status === "live");
  const today = todayKey();

  const todayBookings = bookings.filter((b) => dayKey(b.createdAt) === today);
  const todayCompleted = todayBookings.filter((b) => b.status === "completed");
  const todayIncome = todayCompleted.reduce((s, b) => s + b.platformFee, 0);
  const todaySeatVolume = todayCompleted.reduce((s, b) => s + b.rate, 0);
  const todayOwnerPayout = todayCompleted.reduce(
    (s, b) => s + Math.max(0, b.rate - b.platformFee),
    0
  );

  const filteredUsers = users.filter((u) => {
    if (u.role === "admin") return false;
    if (userRoleFilter !== "all" && u.role !== userRoleFilter) return false;
    if (userCnicFilter !== "all" && u.cnicStatus !== userCnicFilter) return false;
    const q = userQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.phone.includes(q) ||
      u.cnic.includes(q) ||
      (u.email || "").toLowerCase().includes(q)
    );
  });

  const filteredRides =
    rideStatusFilter === "all"
      ? bookings
      : bookings.filter((b) => b.status === rideStatusFilter);

  const days = lastNDays(chartDays);
  const series = incomeByDay(bookings, days);
  const maxFees = Math.max(1, ...series.map((s) => s.fees));
  const rangeFees = series.reduce((s, d) => s + d.fees, 0);
  const rangeRides = series.reduce((s, d) => s + d.rides, 0);
  const statusCounts = bookingStatusCounts(bookings);
  const earners = topEarners(bookings, users, 5);
  const activity = recentActivity({ bookings, walletTx, users, limit: 14 });

  function userById(id: string) {
    return users.find((u) => u.id === id);
  }

  function sendRideEmail(booking: Booking, role: "passenger" | "owner" | "both") {
    const passenger = userById(booking.passengerId);
    const owner = userById(booking.driverId);
    const subject = rideReceiptSubject(booking);
    const body = rideReceiptBody({
      booking,
      passenger,
      owner,
      toRole: role,
    });

    let to = emailTo.trim();
    if (!to) {
      if (role === "passenger") to = passenger?.email || "";
      else if (role === "owner") to = owner?.email || "";
      else {
        to = [passenger?.email, owner?.email].filter(Boolean).join(",");
      }
    }
    if (!to) {
      show("Add an email on the user, or type To address");
      return;
    }
    openMailto(to, subject, body);
    setEmailLog((log) => [
      {
        at: new Date().toISOString(),
        to,
        subject,
        bookingId: booking.id,
      },
      ...log,
    ]);
    show(`Email draft opened · ${to}`);
  }

  const tabs = [
    ["dash", t("dashboard")],
    ["analytics", "Analytics"],
    ["verify", `${t("verification")}${pending ? ` (${pending})` : ""}`],
    ["users", "Users"],
    ["income", "Income"],
    ["rides", "Rides"],
    ["email", "Email"],
    ["sos", `SOS${liveSos.length ? ` (${liveSos.length})` : ""}`],
    ["settings", t("settings")],
  ] as const;

  return (
    <main className="page max-w-6xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-caps">{t("admin")}</p>
          <h1 className="font-display text-26 font-bold">Ops console</h1>
          <p className="mt-1 text-14 text-muted">
            Live metrics, users, income, CSV export, ride emails
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              downloadCsv(`humsafar-users-${today}.csv`, usersToCsv(users));
              show("Users CSV downloaded");
            }}
          >
            Export users
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              downloadCsv(
                `humsafar-rides-${today}.csv`,
                bookingsToCsv(bookings, users)
              );
              show("Rides CSV downloaded");
            }}
          >
            Export rides
          </Button>
          <Button variant="ghost" onClick={() => logout()}>
            Sign out
          </Button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`chip whitespace-nowrap ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "dash" ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Today completed" value={todayCompleted.length} />
            <Stat label="Today HumSafar income" value={`Rs ${todayIncome}`} />
            <Stat label="Pending verify" value={pending} />
            <Stat label="Live SOS" value={liveSos.length} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="All-time fees" value={`Rs ${feeTotal}`} />
            <Stat
              label="Users"
              value={users.filter((u) => u.role !== "admin").length}
            />
            <Stat
              label="Active bookings"
              value={
                bookings.filter(
                  (b) =>
                    b.status === "requested" ||
                    b.status === "accepted" ||
                    b.status === "ongoing"
                ).length
              }
            />
            <Stat label="Today seat volume" value={`Rs ${todaySeatVolume}`} />
          </div>

          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-18 font-bold">
                Fee income · last {chartDays} days
              </h2>
              <div className="flex gap-2">
                {([7, 14, 30] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`chip ${chartDays === n ? "active" : ""}`}
                    onClick={() => setChartDays(n)}
                  >
                    {n}d
                  </button>
                ))}
              </div>
            </div>
            <p className="text-14 text-muted">
              Rs {rangeFees} fees · {rangeRides} completed rides in range
            </p>
            <div className="flex h-36 items-end gap-1.5">
              {series.map((d) => (
                <div
                  key={d.day}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1"
                  title={`${d.day}: Rs ${d.fees} · ${d.rides} rides`}
                >
                  <span className="text-[10px] text-muted">{d.fees || ""}</span>
                  <div
                    className="w-full rounded-t-md bg-teal"
                    style={{
                      height: `${Math.max(4, Math.round((d.fees / maxFees) * 100))}%`,
                      opacity: d.fees ? 1 : 0.25,
                    }}
                  />
                  <span className="text-[10px] text-muted">
                    {d.day.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-3">
              <h2 className="font-display text-18 font-bold">Pipeline</h2>
              <div className="flex flex-wrap gap-2">
                {Object.entries(statusCounts).map(([status, n]) => (
                  <button
                    key={status}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setRideStatusFilter(status as BookingStatus);
                      setTab("rides");
                    }}
                  >
                    {status}: {n}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button variant="secondary" onClick={() => setTab("verify")}>
                  Verification queue
                </Button>
                <Button variant="secondary" onClick={() => setTab("analytics")}>
                  Deep analytics
                </Button>
                <Button variant="secondary" onClick={() => setTab("email")}>
                  Email receipts
                </Button>
              </div>
            </Card>
            <Card className="space-y-3">
              <h2 className="font-display text-18 font-bold">Live activity</h2>
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {activity.length === 0 ? (
                  <p className="text-muted">No activity yet</p>
                ) : (
                  activity.map((a, i) => (
                    <div
                      key={`${a.at}-${i}`}
                      className="border-b border-line pb-2 last:border-0"
                    >
                      <p className="text-14 font-semibold">{a.title}</p>
                      <p className="text-12 text-muted">{a.detail}</p>
                      <p className="text-12 text-muted">
                        {new Date(a.at).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === "analytics" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {([7, 14, 30] as const).map((n) => (
              <button
                key={n}
                type="button"
                className={`chip ${chartDays === n ? "active" : ""}`}
                onClick={() => setChartDays(n)}
              >
                Last {n} days
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Range app income" value={`Rs ${rangeFees}`} />
            <Stat label="Range completed" value={rangeRides} />
            <Stat
              label="Avg fee / ride"
              value={
                rangeRides
                  ? `Rs ${Math.round(rangeFees / rangeRides)}`
                  : "—"
              }
            />
          </div>
          <Card className="space-y-3">
            <h2 className="font-display text-18 font-bold">Daily breakdown</h2>
            <div className="overflow-x-auto">
              <table className="table-pro">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Rides</th>
                    <th>Seat volume</th>
                    <th>Owner net</th>
                    <th>HumSafar fee</th>
                  </tr>
                </thead>
                <tbody>
                  {[...series].reverse().map((d) => (
                    <tr key={d.day}>
                      <td>{d.day}</td>
                      <td>{d.rides}</td>
                      <td>Rs {d.volume}</td>
                      <td>Rs {d.ownerNet}</td>
                      <td className="font-bold text-teal">Rs {d.fees}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                downloadCsv(`humsafar-income-${chartDays}d.csv`, [
                  ["day", "rides", "volume", "ownerNet", "fees"],
                  ...series.map((d) => [
                    d.day,
                    String(d.rides),
                    String(d.volume),
                    String(d.ownerNet),
                    String(d.fees),
                  ]),
                ]);
                show("Income CSV downloaded");
              }}
            >
              Export income CSV
            </Button>
          </Card>
          <Card className="space-y-3">
            <h2 className="font-display text-18 font-bold">
              Top owners by wallet earnings
            </h2>
            {earners.length === 0 ? (
              <p className="text-muted">No completed rides yet</p>
            ) : (
              <div className="space-y-2">
                {earners.map((e, i) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-mist px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold">
                        #{i + 1} {e.user?.name || e.id}
                      </p>
                      <p className="text-12 text-muted">
                        {e.rides} rides · {e.user?.phone}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="font-bold text-teal">Rs {e.net}</p>
                      <p className="text-12 text-muted">fee Rs {e.fees}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["Passengers", users.filter((u) => u.role === "passenger").length],
                [
                  "Car/bike owners",
                  users.filter((u) => u.role === "driver" || u.role === "both")
                    .length,
                ],
                ["CNIC pending", pendingCnic.length],
                ["Vehicle pending", pendingVehicles.length],
              ] as const
            ).map(([label, value]) => (
              <Stat key={label} label={label} value={value} />
            ))}
          </div>
        </div>
      ) : null}

      {tab === "verify" ? (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-display text-18 font-bold">CNIC</h2>
            {pendingCnic.length === 0 ? (
              <p className="text-muted">No pending CNICs</p>
            ) : null}
            {pendingCnic.map((u) => (
              <Card key={`cnic-${u.id}`} className="space-y-3">
                <div>
                  <p className="font-bold">{u.name}</p>
                  <p className="text-14 text-muted">
                    {u.phone} · {u.cnic} · {roleLabel(u)} · {u.gender} ·{" "}
                    {u.age}
                  </p>
                </div>
                <input
                  className="input"
                  placeholder={t("reason")}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    onClick={() => {
                      setCnicStatus(u.id, "approved");
                      show(t("approve"));
                    }}
                  >
                    {t("approve")}
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      setCnicStatus(
                        u.id,
                        "rejected",
                        rejectReason || "Docs unclear"
                      );
                      show(t("rejectBtn"));
                    }}
                  >
                    {t("rejectBtn")}
                  </Button>
                </div>
              </Card>
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-18 font-bold">
              Vehicles (car / bike)
            </h2>
            {pendingVehicles.length === 0 ? (
              <p className="text-muted">No pending vehicles</p>
            ) : null}
            {pendingVehicles.map((u) => {
              const v = u.vehicle!;
              return (
                <Card key={`veh-${u.id}`} className="space-y-3">
                  <div>
                    <p className="font-bold">{u.name}</p>
                    <p className="text-14 text-muted">
                      {u.phone} · {roleLabel(u)}
                    </p>
                    <p className="mt-1 text-14 font-semibold">
                      {v.kind === "bike" ? "Bike" : "Car"} · {v.make} {v.model}{" "}
                      ({v.year}) · {v.color}
                    </p>
                    <p className="text-14">
                      Plate {v.plate} · seats {v.seats}
                      {u.licence ? ` · licence exp ${u.licence.expiry}` : ""}
                    </p>
                  </div>
                  <input
                    className="input"
                    placeholder={t("reason")}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        setVehicleStatus(u.id, "approved");
                        show("Vehicle approved");
                      }}
                    >
                      {t("approve")}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => {
                        setVehicleStatus(
                          u.id,
                          "rejected",
                          rejectReason || "Vehicle docs unclear"
                        );
                        show(t("rejectBtn"));
                      }}
                    >
                      {t("rejectBtn")}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </section>
        </div>
      ) : null}

      {tab === "income" ? (
        <div className="space-y-4">
          <Card className="space-y-2">
            <h2 className="font-display text-20 font-bold">
              Daily income · {today}
            </h2>
            <p className="text-14 text-muted">
              HumSafar earns the platform fee (default {settings.feePercent}% of
              seat) when a ride is completed via wallet.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Completed rides" value={todayCompleted.length} />
              <Stat label="App income" value={`Rs ${todayIncome}`} />
              <Stat label="Paid to owners" value={`Rs ${todayOwnerPayout}`} />
            </div>
          </Card>
          {todayCompleted.length === 0 ? (
            <p className="text-muted">No completed rides today yet</p>
          ) : (
            <div className="overflow-x-auto card !p-0">
              <table className="table-pro">
                <thead>
                  <tr>
                    <th>Ride</th>
                    <th>Passenger</th>
                    <th>Owner</th>
                    <th>Seat</th>
                    <th>App fee</th>
                    <th>Owner net</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {todayCompleted.map((b) => {
                    const p = userById(b.passengerId);
                    const o = userById(b.driverId);
                    const net = Math.max(0, b.rate - b.platformFee);
                    return (
                      <tr key={b.id}>
                        <td>
                          <p className="font-semibold">
                            {b.pickup} → {b.drop}
                          </p>
                          <p className="text-12 text-muted">{b.id}</p>
                        </td>
                        <td>
                          {p?.name}
                          <p className="text-12 text-muted">{p?.email || "—"}</p>
                        </td>
                        <td>
                          {o?.name}
                          <p className="text-12 text-muted">{o?.email || "—"}</p>
                        </td>
                        <td>Rs {b.rate}</td>
                        <td className="font-bold text-teal">
                          Rs {b.platformFee}
                        </td>
                        <td>Rs {net}</td>
                        <td>
                          <button
                            type="button"
                            className="text-14 font-bold text-teal"
                            onClick={() => {
                              setEmailBookingId(b.id);
                              setEmailRole("both");
                              setEmailTo(
                                [p?.email, o?.email].filter(Boolean).join(",")
                              );
                              setTab("email");
                            }}
                          >
                            Email both
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <Card>
            <h3 className="font-bold">All-time HumSafar fees</h3>
            <p className="mt-1 font-display text-28 font-extrabold">
              Rs {feeTotal}
            </p>
            <p className="text-14 text-muted">
              Across {completed.length} completed rides
            </p>
          </Card>
        </div>
      ) : null}

      {tab === "users" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <input
              className="input min-w-[200px] flex-1"
              placeholder="Search name, phone, CNIC, email…"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
            />
            <Button
              variant="secondary"
              onClick={() => {
                downloadCsv(
                  `humsafar-users-filtered-${today}.csv`,
                  usersToCsv(filteredUsers)
                );
                show("Filtered users CSV downloaded");
              }}
            >
              CSV
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All roles"],
                ["passenger", "Passenger"],
                ["driver", "Owner"],
                ["both", "Both"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${userRoleFilter === id ? "active" : ""}`}
                onClick={() => setUserRoleFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All CNIC"],
                ["pending", "Pending"],
                ["approved", "Approved"],
                ["rejected", "Rejected"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${userCnicFilter === id ? "active" : ""}`}
                onClick={() => setUserCnicFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-12 text-muted">
            Showing {filteredUsers.length} users
          </p>
          <div className="overflow-x-auto card !p-0">
            <table className="table-pro">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>CNIC</th>
                  <th>Role</th>
                  <th>Vehicle</th>
                  <th>Wallet</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const vStat = vehicleVerifyStatus(u);
                  return (
                    <tr
                      key={u.id}
                      className={adjUser === u.id ? "bg-teal-soft/40" : ""}
                    >
                      <td>
                        <p className="font-semibold">{u.name}</p>
                        <p className="text-12 text-muted">
                          {u.gender}
                          {u.age != null ? ` · ${u.age}` : ""} · ★ {u.rating}
                        </p>
                      </td>
                      <td>
                        <p className="text-14">{u.phone}</p>
                        <p className="text-12 text-muted">{u.email || "no email"}</p>
                      </td>
                      <td className="whitespace-nowrap font-mono text-13 tracking-wide">
                        {formatCnic(u.cnic)}
                      </td>
                      <td>{roleLabel(u)}</td>
                      <td className="text-14">
                        {u.vehicle ? (
                          <>
                            {u.vehicle.kind} · {u.vehicle.plate}
                            <p className="text-12 text-muted">
                              {vStat || "—"}
                            </p>
                          </>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="font-bold whitespace-nowrap">
                        Rs {u.walletBalance}
                      </td>
                      <td>
                        <div className="flex flex-col gap-1">
                          <Badge tone={u.banned ? "red" : "teal"}>
                            {u.banned ? "banned" : `CNIC ${u.cnicStatus}`}
                          </Badge>
                        </div>
                      </td>
                      <td>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            className="text-14 font-bold text-teal"
                            onClick={() => {
                              setAdjUser(u.id);
                              setAdjAmt(100);
                              setAdjNote(`Adjust ${u.name}`);
                            }}
                          >
                            Adjust
                          </button>
                          <button
                            type="button"
                            className="text-14 font-bold text-teal"
                            onClick={() => {
                              setEditEmailUserId(u.id);
                              setEditEmailValue(u.email || "");
                            }}
                          >
                            Email
                          </button>
                          {u.banned ? (
                            <button
                              type="button"
                              className="text-14 font-bold text-teal"
                              onClick={() => unblockUser(u.id)}
                            >
                              {t("unban")}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="text-14 font-bold text-red"
                              onClick={() => banUser(u.id)}
                            >
                              {t("ban")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {editEmailUserId ? (
            <Card className="space-y-3">
              <h3 className="font-bold">
                Set email ·{" "}
                {users.find((u) => u.id === editEmailUserId)?.name}
              </h3>
              <input
                className="input"
                type="email"
                placeholder="name@example.com"
                value={editEmailValue}
                onChange={(e) => setEditEmailValue(e.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    updateUser(editEmailUserId, {
                      email: editEmailValue.trim() || undefined,
                    });
                    show("Email saved");
                    setEditEmailUserId("");
                  }}
                >
                  Save email
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setEditEmailUserId("")}
                >
                  Cancel
                </Button>
              </div>
            </Card>
          ) : null}

          <Card className="space-y-3">
            <h3 className="font-bold">Adjust wallet</h3>
            <p className="text-14 text-muted">
              {adjUser
                ? `Selected: ${users.find((u) => u.id === adjUser)?.name || adjUser}`
                : "Tap Adjust on a user above"}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">Amount (+ credit / − debit)</span>
                <input
                  className="input"
                  type="number"
                  value={adjAmt}
                  onChange={(e) => setAdjAmt(Number(e.target.value))}
                />
              </label>
              <label className="block">
                <span className="field-label">{t("reason")}</span>
                <input
                  className="input"
                  value={adjNote}
                  onChange={(e) => setAdjNote(e.target.value)}
                  placeholder="Reason required"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => setAdjAmt(Math.abs(adjAmt) || 100)}
              >
                + Credit
              </Button>
              <Button
                variant="secondary"
                onClick={() => setAdjAmt(-Math.abs(adjAmt || 100))}
              >
                − Debit
              </Button>
              <Button
                onClick={() => {
                  if (!adjUser) {
                    show("Select a user first");
                    return;
                  }
                  if (!adjNote.trim()) {
                    show("Reason required");
                    return;
                  }
                  if (!adjAmt) {
                    show("Enter amount");
                    return;
                  }
                  adjustWallet(adjUser, adjAmt, adjNote);
                  show(
                    `Wallet ${adjAmt > 0 ? "credited" : "debited"} Rs ${Math.abs(adjAmt)}`
                  );
                }}
              >
                Save
              </Button>
            </div>
          </Card>

          <div>
            <h3 className="mb-2 font-bold">Recent wallet activity</h3>
            <div className="space-y-2">
              {walletTx.length === 0 ? (
                <p className="text-muted">No transactions yet</p>
              ) : (
                walletTx.slice(0, 20).map((tx) => {
                  const who = users.find((u) => u.id === tx.userId);
                  return (
                    <Card key={tx.id} className="flex justify-between !py-3">
                      <div>
                        <p className="font-semibold">{tx.note}</p>
                        <p className="text-12 text-muted">
                          {who?.name || tx.userId} · {tx.type}
                        </p>
                      </div>
                      <p
                        className={`font-bold ${tx.amount < 0 ? "text-red" : "text-teal"}`}
                      >
                        {tx.amount > 0 ? "+" : ""}
                        {tx.amount}
                      </p>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : null}

      {tab === "rides" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                "all",
                "requested",
                "accepted",
                "ongoing",
                "completed",
                "cancelled",
                "rejected",
              ] as const
            ).map((id) => (
              <button
                key={id}
                type="button"
                className={`chip ${rideStatusFilter === id ? "active" : ""}`}
                onClick={() => setRideStatusFilter(id)}
              >
                {id}
                {id !== "all" && statusCounts[id]
                  ? ` (${statusCounts[id]})`
                  : ""}
              </button>
            ))}
            <Button
              variant="secondary"
              onClick={() => {
                downloadCsv(
                  `humsafar-rides-filtered-${today}.csv`,
                  bookingsToCsv(filteredRides, users)
                );
                show("Filtered rides CSV downloaded");
              }}
            >
              CSV
            </Button>
          </div>
          {filteredRides.length === 0 ? (
            <p className="text-muted">No rides</p>
          ) : (
            filteredRides.map((b) => {
              const p = userById(b.passengerId);
              const o = userById(b.driverId);
              const net = Math.max(0, b.rate - b.platformFee);
              return (
                <Card key={b.id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {b.pickup} → {b.drop}
                      </p>
                      <p className="text-12 text-muted">
                        {b.id} · {new Date(b.createdAt).toLocaleString()} ·
                        code {b.pickupCode}
                      </p>
                    </div>
                    <Badge tone="mist">{b.status}</Badge>
                  </div>
                  <p className="text-14">
                    Passenger: <span className="font-semibold">{p?.name}</span>{" "}
                    · {p?.phone} · {p?.email || "no email"}
                  </p>
                  <p className="text-14">
                    Owner: <span className="font-semibold">{o?.name}</span> ·{" "}
                    {o?.phone} · {o?.email || "no email"}
                    {o?.vehicle
                      ? ` · ${o.vehicle.kind} ${o.vehicle.plate}`
                      : ""}
                  </p>
                  <p className="text-14 text-muted">
                    Seat Rs {b.rate} · HumSafar Rs {b.platformFee} · owner Rs{" "}
                    {net} · {b.paymentNote}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setEmailBookingId(b.id);
                        setEmailRole("passenger");
                        setEmailTo(p?.email || "");
                        setTab("email");
                      }}
                    >
                      Email passenger
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setEmailBookingId(b.id);
                        setEmailRole("owner");
                        setEmailTo(o?.email || "");
                        setTab("email");
                      }}
                    >
                      Email owner
                    </Button>
                    <Button
                      onClick={() => {
                        setEmailBookingId(b.id);
                        setEmailRole("both");
                        setEmailTo(
                          [p?.email, o?.email].filter(Boolean).join(",")
                        );
                        setTab("email");
                      }}
                    >
                      Email both · full details
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
          <h3 className="font-bold">{t("complaints")}</h3>
          {complaints.length === 0 ? (
            <p className="text-muted">No complaints</p>
          ) : null}
          {complaints.map((c) => (
            <Card key={c.id} className="space-y-2">
              <p className="text-14">{c.text}</p>
              <p className="text-12 text-muted">
                {userById(c.fromUserId)?.name} →{" "}
                {userById(c.againstUserId)?.name}
                {c.bookingId ? ` · ${c.bookingId}` : ""}
              </p>
              <Badge tone="marigold">{c.status}</Badge>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => resolveComplaint(c.id, "in_progress")}
                >
                  In progress
                </Button>
                <Button onClick={() => resolveComplaint(c.id, "resolved")}>
                  Resolve
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {tab === "email" ? (
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-display text-20 font-bold">
              Ride receipt email
            </h2>
            <p className="text-14 text-muted">
              Opens your mail app with a full receipt (route, people, wallet
              split). Demo: uses seed emails like hamza@demo.humsafar.pk
            </p>
            <label className="block">
              <span className="field-label">Ride</span>
              <select
                className="input"
                value={emailBookingId}
                onChange={(e) => {
                  const id = e.target.value;
                  setEmailBookingId(id);
                  const b = bookings.find((x) => x.id === id);
                  if (!b) return;
                  const p = userById(b.passengerId);
                  const o = userById(b.driverId);
                  if (emailRole === "passenger") setEmailTo(p?.email || "");
                  else if (emailRole === "owner") setEmailTo(o?.email || "");
                  else
                    setEmailTo(
                      [p?.email, o?.email].filter(Boolean).join(",")
                    );
                }}
              >
                <option value="">Select a ride…</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.status} · {b.pickup} → {b.drop} · Rs {b.rate}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["passenger", "Passenger"],
                  ["owner", "Owner"],
                  ["both", "Both"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${emailRole === id ? "active" : ""}`}
                  onClick={() => {
                    setEmailRole(id);
                    const b = bookings.find((x) => x.id === emailBookingId);
                    if (!b) return;
                    const p = userById(b.passengerId);
                    const o = userById(b.driverId);
                    if (id === "passenger") setEmailTo(p?.email || "");
                    else if (id === "owner") setEmailTo(o?.email || "");
                    else
                      setEmailTo(
                        [p?.email, o?.email].filter(Boolean).join(",")
                      );
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="field-label">To (email)</span>
              <input
                className="input"
                type="text"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="user@email.com"
              />
            </label>
            {emailBookingId ? (
              <pre className="max-h-64 overflow-auto rounded-xl bg-mist p-3 text-12 whitespace-pre-wrap">
                {(() => {
                  const b = bookings.find((x) => x.id === emailBookingId);
                  if (!b) return "";
                  return rideReceiptBody({
                    booking: b,
                    passenger: userById(b.passengerId),
                    owner: userById(b.driverId),
                    toRole: emailRole,
                  });
                })()}
              </pre>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                className="flex-1"
                onClick={() => {
                  const b = bookings.find((x) => x.id === emailBookingId);
                  if (!b) {
                    show("Select a ride");
                    return;
                  }
                  sendRideEmail(b, emailRole);
                }}
              >
                Open email with full details
              </Button>
              <Button
                variant="secondary"
                onClick={async () => {
                  const b = bookings.find((x) => x.id === emailBookingId);
                  if (!b) {
                    show("Select a ride");
                    return;
                  }
                  const text = rideReceiptBody({
                    booking: b,
                    passenger: userById(b.passengerId),
                    owner: userById(b.driverId),
                    toRole: emailRole,
                  });
                  try {
                    await navigator.clipboard.writeText(text);
                    show("Receipt copied");
                  } catch {
                    show("Could not copy");
                  }
                }}
              >
                Copy receipt
              </Button>
            </div>
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                const list = todayCompleted.length
                  ? todayCompleted
                  : completed.slice(0, 5);
                if (list.length === 0) {
                  show("No rides to email");
                  return;
                }
                list.forEach((b) => sendRideEmail(b, "both"));
                show(`Opened ${list.length} receipt draft(s)`);
              }}
            >
              Email today&apos;s completed riders (both sides)
            </Button>
          </Card>
          <div>
            <h3 className="mb-2 font-bold">Email log (this session)</h3>
            {emailLog.length === 0 ? (
              <p className="text-muted">No drafts opened yet</p>
            ) : (
              <div className="space-y-2">
                {emailLog.map((row, i) => (
                  <Card key={`${row.at}-${i}`} className="!py-3">
                    <p className="font-semibold">{row.subject}</p>
                    <p className="text-12 text-muted">
                      To {row.to} · {row.bookingId} ·{" "}
                      {new Date(row.at).toLocaleString()}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {tab === "sos" ? (
        <div className="space-y-3">
          {liveSos.length === 0 ? (
            <p className="text-muted">No live SOS</p>
          ) : (
            liveSos.map((s) => {
              const u = userById(s.userId);
              return (
                <Card key={s.id} className="space-y-3 border-red">
                  <Badge tone="red">LIVE</Badge>
                  <p className="font-bold">{s.location}</p>
                  <p className="text-14 text-muted">
                    {u?.name || s.userId} · {u?.phone || "—"} ·{" "}
                    {new Date(s.at).toLocaleString()}
                  </p>
                  {s.bookingId ? (
                    <p className="text-12 text-muted">Booking {s.bookingId}</p>
                  ) : null}
                  <Button
                    variant="secondary"
                    onClick={() => {
                      closeSos(s.id);
                      show("SOS closed");
                    }}
                  >
                    Mark closed
                  </Button>
                </Card>
              );
            })
          )}
          {sosAlerts.some((s) => s.status === "closed") ? (
            <div className="space-y-2 pt-2">
              <p className="text-12 font-bold uppercase tracking-wide text-muted">
                Closed
              </p>
              {sosAlerts
                .filter((s) => s.status === "closed")
                .map((s) => {
                  const u = userById(s.userId);
                  return (
                    <Card key={s.id} className="opacity-70">
                      <Badge>Closed</Badge>
                      <p className="mt-2 text-14">
                        {u?.name || s.userId} · {s.location}
                      </p>
                    </Card>
                  );
                })}
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "settings" ? (
        <Card className="space-y-3">
          <Field
            label="Suggest per km"
            value={settings.perKm}
            onChange={(n) => setSettings({ perKm: n })}
          />
          <p className="text-12 text-muted !-mt-1">
            Owners see this as a suggestion only — they can set any seat price.
          </p>
          <Field
            label="Fee %"
            value={settings.feePercent}
            onChange={(n) => setSettings({ feePercent: n })}
          />
          <Field
            label="Suggest band floor (Rs)"
            value={settings.minRate}
            onChange={(n) => setSettings({ minRate: n })}
          />
          <Field
            label="Suggest band ceiling (Rs)"
            value={settings.maxRate}
            onChange={(n) => setSettings({ maxRate: n })}
          />
          <Field
            label="Signup bonus"
            value={settings.signupBonus}
            onChange={(n) => setSettings({ signupBonus: n })}
          />
          <Button
            onClick={() => {
              setSettings({ ...settings });
              show("Settings saved");
            }}
          >
            {t("save")}
          </Button>
          <p className="text-12 text-muted">
            Changes apply immediately in this demo. Receipts use the Email tab
            (mailto drafts). CSV exports live under Analytics / Users / Rides.
          </p>
        </Card>
      ) : null}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-card">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        className="input"
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
