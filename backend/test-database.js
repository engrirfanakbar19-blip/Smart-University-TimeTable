
const db = require("./database");

// Inspect lectures table
const lectureColumns = db.prepare(
    "PRAGMA table_info(lectures)"
).all();

console.log("\nLectures table columns:");

lectureColumns.forEach(column => {
    console.log(column.name);
});

// Inspect notification logs table
const notificationColumns = db.prepare(
    "PRAGMA table_info(notification_logs)"
).all();

console.log("\nNotification logs table columns:");

notificationColumns.forEach(column => {
    console.log(column.name);
});

// Close database connection
db.close();
