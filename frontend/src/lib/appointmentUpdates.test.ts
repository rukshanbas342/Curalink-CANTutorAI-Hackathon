import assert from "node:assert/strict";
import { test } from "node:test";
import type { Appointment } from "./appointmentService.ts";
import { decidedSince, snapshot } from "./appointmentUpdates.ts";

const appt = (id: string, status: Appointment["status"]): Appointment => ({
  id,
  doctorId: "d",
  clinician: "Dr. Sarah Chen",
  clinic: "Maple Health",
  startsAt: "2026-12-02T15:30:00Z",
  timeZone: "America/Toronto",
  status,
});

test("first load announces nothing", () => {
  assert.deepEqual(decidedSince(null, [appt("a", "confirmed")]), []);
});

test("a waiting request that the clinician confirmed or declined is announced", () => {
  const before = snapshot([appt("a", "requested"), appt("b", "requested"), appt("c", "requested")]);
  const now = [appt("a", "confirmed"), appt("b", "declined"), appt("c", "requested")];
  assert.deepEqual(
    decidedSince(before, now).map((a) => a.id),
    ["a", "b"],
  );
});

test("patient cancellations, old decisions and brand-new requests are not announced", () => {
  const before = snapshot([appt("a", "requested"), appt("b", "confirmed")]);
  const now = [appt("a", "cancelled"), appt("b", "confirmed"), appt("new", "confirmed")];
  assert.deepEqual(decidedSince(before, now), []);
});
