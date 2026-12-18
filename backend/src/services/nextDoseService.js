import { localParts, minutesUntil } from "./timeService.js";

// Returns the soonest upcoming reminder across the given medicines, or null if none are scheduled.
// It takes the time as an argument, so tests can check it at any moment.
export function findNextDose(medicines, timeZone, now = new Date()) {
    const { minutes } = localParts(timeZone, now);
    let next = null;

    for (const m of medicines) {
        for (const time of m.scheduleTimes || []) {
            const away = minutesUntil(time, minutes);
            if (!next || away < next.minutesAway) {
                next = {
                    medicineId: m._id,
                    name: m.name,
                    dose: m.dose || "",
                    time,
                    minutesAway: away,
                };
            }
        }
    }

    return next;
}