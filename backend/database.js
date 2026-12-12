
const Database = require("better-sqlite3");
const path = require("path");

// Create or connect to the database file
const dbPath = path.join(__dirname, "timetable.db");
const db = new Database(dbPath);

// Enable foreign key support
db.pragma("foreign_keys = ON");

console.log("SQLite database connected successfully!");

// Create lectures table if it doesn't exist
db.exec(`
    CREATE TABLE IF NOT EXISTS lectures (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject TEXT NOT NULL,
        teacher TEXT NOT NULL,
        room TEXT NOT NULL,
        day TEXT NOT NULL,
        time TEXT NOT NULL
    )
`);

console.log("Lectures table created successfully!");

// Add section column if it does not already exist
const lectureColumns = db.prepare(
    "PRAGMA table_info(lectures)"
).all();

const hasSectionColumn = lectureColumns.some(
    column => column.name === "section"
);

if (!hasSectionColumn) {
    db.exec(`
        ALTER TABLE lectures
        ADD COLUMN section TEXT NOT NULL DEFAULT 'Unassigned'
    `);

    console.log("Section column added successfully!");
} else {
    console.log("Section column already exists!");
}

// Display existing lecture records
const lectures = db.prepare(
    "SELECT * FROM lectures"
).all();

console.log("Existing lecture records:");
console.log(lectures);

// Inspect students table
const studentColumns = db.prepare(
    "PRAGMA table_info(students)"
).all();

console.log("Students table columns:");
studentColumns.forEach(column => {
    console.log(column.name);
});

// Create students table
db.exec(`
    CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        section TEXT NOT NULL
    )
`);

console.log("Students table created successfully!");

// Add teacher_email column to lectures table
const lectureColumnsForTeacher = db.prepare(
    "PRAGMA table_info(lectures)"
).all();

const hasTeacherEmailColumn = lectureColumnsForTeacher.some(
    column => column.name === "teacher_email"
);

if (!hasTeacherEmailColumn) {
    db.exec(`
        ALTER TABLE lectures
        ADD COLUMN teacher_email TEXT NOT NULL DEFAULT ''
    `);

    console.log("Teacher email column added successfully!");
} else {
    console.log("Teacher email column already exists!");
}

// Create notification logs table
db.exec(`
    CREATE TABLE IF NOT EXISTS notification_logs (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        lecture_id INTEGER NOT NULL,

        notification_type TEXT NOT NULL,

        notification_date TEXT NOT NULL,

        recipient_email TEXT NOT NULL,

        sent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        UNIQUE (
            lecture_id,
            notification_type,
            notification_date,
            recipient_email
        )

    )
`);

console.log("Notification logs table created successfully!");

module.exports = db;
