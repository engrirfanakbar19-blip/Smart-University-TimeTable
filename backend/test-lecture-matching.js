const {
    getLecturesStartingNow
} = require("./notification-scheduler");

console.log("Testing lecture-time matching...\n");

// Monday, December 14, 2026, at 10:00 AM Pakistan time
const testDate = new Date("2026-12-14T05:00:00Z");

// Find lectures starting at this time
const matchingLectures = getLecturesStartingNow(testDate);

console.log("Matching lectures:", matchingLectures.length);

matchingLectures.forEach(lecture => {

    console.log("Subject:", lecture.subject);
    console.log("Teacher:", lecture.teacher);
    console.log("Day:", lecture.day);
    console.log("Time:", lecture.time);

    console.log("-----------------------------");

});

// Close database connection
require("./database").close();