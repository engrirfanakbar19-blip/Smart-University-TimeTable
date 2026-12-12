const {
    normalizeDay,
    isWeekday
} = require("./notification-scheduler");

console.log("Testing weekday validation...\n");

const testDays = [
    "Monday",
    "tuesday",
    "WEDNESDAY",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

testDays.forEach(day => {

    console.log(
        day + ":",
        isWeekday(day)
    );

});

console.log(
    "\nDay with extra spaces:",
    normalizeDay("  MONDAY  ")
);

console.log(
    "Invalid day:",
    isWeekday("Holiday")
);

require("./database").close();