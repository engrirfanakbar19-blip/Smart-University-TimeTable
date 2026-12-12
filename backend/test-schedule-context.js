const {
    getScheduleContext
} = require("./notification-scheduler");

console.log("Testing Pakistan date and time...\n");

// December 14, 2026, at 10:00 AM in Pakistan
const testDate = new Date("2026-12-14T05:00:00Z");

const result = getScheduleContext(testDate);

console.log("Weekday:", result.day);
console.log("Date:", result.date);
console.log("Minutes:", result.minutes);

require("./database").close();