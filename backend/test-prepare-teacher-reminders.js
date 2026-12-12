const {
    prepareTeacherReminders
} = require("./notification-scheduler");

console.log("Testing teacher reminder preparation...\n");

// Monday, December 14, 2026, at 10 AM Pakistan time
const testDate = new Date("2026-12-14T05:00:00Z");

// Tomorrow is Tuesday, December 15
const reminders = prepareTeacherReminders(
    "tomorrow",
    testDate
);

console.log("Prepared reminders:", reminders.length);

reminders.forEach(reminder => {

    console.log("\nTeacher:", reminder.teacherName);
    console.log("Recipient:", reminder.teacherEmail);
    console.log("Lecture count:", reminder.lectureCount);
    console.log("Email subject:", reminder.email.subject);

});

// Test a weekend target date
const weekendDate = new Date("2026-12-18T05:00:00Z");

const weekendReminders = prepareTeacherReminders(
    "tomorrow",
    weekendDate
);

console.log(
    "\nSaturday reminders:",
    weekendReminders.length
);

require("./database").close();