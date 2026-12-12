const {
    getTeacherLecturesForDay,
    buildTeacherReminderEmail
} = require("./notification-scheduler");

console.log("Testing teacher reminder email content...\n");

const teacherEmail = "noman@gmail.com";

const lectures = getTeacherLecturesForDay(
    "thursday",
    teacherEmail
);

const email = buildTeacherReminderEmail(
    teacherEmail,
    lectures,
    "today",
    "2026-12-17"
);

console.log("Recipient:", email.to);
console.log("Subject:", email.subject);

console.log("\nPlain text email:");
console.log(email.text);

console.log("\nHTML email generated:", Boolean(email.html));

require("./database").close();