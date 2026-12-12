const {
    prepareStudentNotifications
} = require("./notification-scheduler");

console.log("Testing student notification preparation...\n");

// Monday, December 14, 2026, at 10 AM Pakistan time
const testDate = new Date("2026-12-14T05:00:00Z");

const notifications = prepareStudentNotifications(testDate);

console.log(
    "Prepared student notifications:",
    notifications.length
);

notifications.forEach(notification => {

    console.log("\nStudent:", notification.studentName);
    console.log("Subject:", notification.subject);
    console.log("Email subject:", notification.email.subject);
    console.log("HTML generated:", Boolean(notification.email.html));

});

require("./database").close();