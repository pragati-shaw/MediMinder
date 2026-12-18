import { test } from "node:test";
import assert from "node:assert/strict";
import { findNextDose } from "../src/services/nextDoseService.js";

const meds = [
    { _id: "a", name: "Atorvastatin", dose: "10 mg", scheduleTimes: ["20:00"] },
    { _id: "b", name: "Metformin", dose: "500 mg", scheduleTimes: ["08:00", "12:00"] },
];

test("returns null when no medicine has reminder times", () => {
    const now = new Date("2026-12-17T03:30:00Z");
    assert.equal(findNextDose([], "UTC", now), null);
    assert.equal(findNextDose([{ name: "X", scheduleTimes: [] }], "UTC", now), null);
});

test("picks the soonest reminder across all medicines", () => {
    // 09:00 UTC: Metformin at 12:00 comes before Atorvastatin at 20:00
    const now = new Date("2026-12-17T09:00:00Z");
    const next = findNextDose(meds, "UTC", now);
    assert.equal(next.name, "Metformin");
    assert.equal(next.time, "12:00");
    assert.equal(next.minutesAway, 180);
});

test("wraps to tomorrow when every reminder has passed", () => {
    // 21:00 UTC: the next reminder is Metformin at 08:00 tomorrow, 11 hours away
    const now = new Date("2026-12-17T21:00:00Z");
    const next = findNextDose(meds, "UTC", now);
    assert.equal(next.name, "Metformin");
    assert.equal(next.time, "08:00");
    assert.equal(next.minutesAway, 11 * 60);
});

test("uses the user's time zone, not the server's", () => {
    // 02:30 UTC is 08:00 in India, so a 08:30 reminder is 30 minutes away
    const now = new Date("2026-12-17T02:30:00Z");
    const next = findNextDose(
        [{ name: "Amlodipine", dose: "5 mg", scheduleTimes: ["08:30"] }],
        "Asia/Kolkata",
        now
    );
    assert.equal(next.minutesAway, 30);
});

test("reports due now when a reminder time is this minute", () => {
    const now = new Date("2026-12-17T08:00:00Z");
    const next = findNextDose(
        [{ name: "Aspirin", dose: "75 mg", scheduleTimes: ["08:00"] }],
        "UTC",
        now
    );
    assert.equal(next.minutesAway, 0);
});