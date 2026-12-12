const {
    convertTimeToMinutes,
    getLectureStartMinutes
} = require("./notification-scheduler");

console.log("Testing lecture time parser...\n");

console.log(
    "10:00 AM:",
    convertTimeToMinutes("10:00 AM")
);

console.log(
    "12:00 PM:",
    convertTimeToMinutes("12:00 PM")
);

console.log(
    "12:00 AM:",
    convertTimeToMinutes("12:00 AM")
);

console.log(
    "Lecture start time:",
    getLectureStartMinutes("10:00 AM - 11:00 AM")
);

console.log(
    "Invalid time:",
    convertTimeToMinutes("25:00 PM")
);

require("./database").close();