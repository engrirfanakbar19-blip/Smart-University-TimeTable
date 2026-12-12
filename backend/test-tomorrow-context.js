const {
    getTomorrowContext
} = require("./notification-scheduler");

console.log("Testing tomorrow's schedule context...\n");

// Monday, December 14, 2026, at 10:00 AM Pakistan time
const testDate = new Date("2026-12-14T05:00:00Z");

const tomorrow = getTomorrowContext(testDate);

console.log("Tomorrow's weekday:", tomorrow.day);
console.log("Tomorrow's date:", tomorrow.date);
console.log("Pakistan timezone:", "Asia/Karachi");

require("./database").close();