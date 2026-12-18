const MINUTES_PER_DAY = 24 * 60;

// True if the string is a time zone the browser and Node both understand
export function isValidTimeZone(timeZone) {
    try {
        new Intl.DateTimeFormat("en-US", { timeZone });
        return true;
    } catch {
        return false;
    }
}

// Current date (YYYY-MM-DD) and minutes since midnight in the given time zone
export function localParts(timeZone, date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(date);

    const get = (type) => parts.find((p) => p.type === type).value;

    return {
        date: `${get("year")}-${get("month")}-${get("day")}`,
        minutes: Number(get("hour")) * 60 + Number(get("minute")),
    };
}

// "08:30" -> 510
export function toMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

// Minutes from a reminder time to now, counting past midnight.
// 0 means the reminder is this minute.
export function minutesSince(slotTime, nowMinutes) {
    return (nowMinutes - toMinutes(slotTime) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

// Minutes from now until a reminder time, counting past midnight.
export function minutesUntil(slotTime, nowMinutes) {
    return (toMinutes(slotTime) - nowMinutes + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

// True if the reminder time started less than windowMinutes ago.
// Works across midnight: a 23:50 reminder is still due at 00:05.
export function isDueNow(slotTime, nowMinutes, windowMinutes = 30) {
    return minutesSince(slotTime, nowMinutes) < windowMinutes;
}