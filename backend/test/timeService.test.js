import { test } from "node:test";
import assert from "node:assert/strict";
import {
    toMinutes,
    localParts,
    minutesUntil,
    minutesSince,
    isDueNow,
} from "../src/services/timeService.js";

test("toMinutes converts HH:MM to minutes since midnight", () => {
    assert.equal(toMinutes("00:00"), 0);
    assert.equal(toMinutes("08:30"), 510);
    assert.equal(toMinutes("23:59"), 1439);
});

test("localParts reads the clock in the given time zone", () => {
    // 02:30 UTC is 08:00 in India (UTC+5:30) and 02:30 in UTC
    const instant = new Date("2026-12-17T02:30:00Z");
    assert.equal(localParts("Asia/Kolkata", instant).minutes, 8 * 60);
    assert.equal(localParts("UTC", instant).minutes, 2 * 60 + 30);
    assert.equal(localParts("Asia/Kolkata", instant).date, "2026-12-17");
});

test("minutesUntil counts forward and wraps past midnight", () => {
    assert.equal(minutesUntil("08:00", 7 * 60 + 30), 30);
    assert.equal(minutesUntil("08:00", 8 * 60), 0);
    assert.equal(minutesUntil("08:00", 9 * 60), 23 * 60);
    assert.equal(minutesUntil("00:10", 23 * 60 + 50), 20);
});

test("minutesSince counts back and wraps past midnight", () => {
    assert.equal(minutesSince("08:00", 8 * 60 + 15), 15);
    assert.equal(minutesSince("23:50", 5), 15);
});

test("isDueNow is true only inside the window", () => {
    assert.equal(isDueNow("08:00", 8 * 60), true);
    assert.equal(isDueNow("08:00", 8 * 60 + 29), true);
    assert.equal(isDueNow("08:00", 8 * 60 + 30), false);
    assert.equal(isDueNow("08:00", 7 * 60 + 59), false);
});

test("isDueNow works across midnight", () => {
    // A 23:50 reminder should still fire at 00:05 the next day
    assert.equal(isDueNow("23:50", 5, 30), true);
    assert.equal(isDueNow("23:50", 25, 30), false);
});