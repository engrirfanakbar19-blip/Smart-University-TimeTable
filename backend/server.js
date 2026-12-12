
const express = require("express");
const cors = require("cors");
const {
    startNotificationScheduler
} = require("./notification-scheduler");
require("dotenv").config();
const db = require("./database");

// Google OAuth2 imports
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const {
    getAuthorizationUrl,
    getTokensFromCode,
    oauth2Client
} = require("./gmail-oauth");

const app = express();

// Store temporary OAuth states
const oauthStates = new Map();

app.use(cors());
app.use(express.json());

// SQLite database is used for timetable storage

// Validate lecture time range
function isValidTimeRange(timeText) {

    const timePattern =
        /^(\d{1,2}):(\d{2})\s(AM|PM)\s-\s(\d{1,2}):(\d{2})\s(AM|PM)$/i;

    const match = timeText.match(timePattern);

    if (!match) {
        return false;
    }

    function convertToMinutes(hours, minutes, period) {

        hours = Number(hours);
        minutes = Number(minutes);
        period = period.toUpperCase();

        if (
            hours < 1 || hours > 12 ||
            minutes < 0 || minutes > 59
        ) {
            return -1;
        }

        if (period === "PM" && hours !== 12) {
            hours += 12;
        }

        if (period === "AM" && hours === 12) {
            hours = 0;
        }

        return hours * 60 + minutes;
    }

    const startMinutes = convertToMinutes(
        match[1], match[2], match[3]
    );

    const endMinutes = convertToMinutes(
        match[4], match[5], match[6]
    );

    return (
        startMinutes >= 0 &&
        endMinutes >= 0 &&
        endMinutes > startMinutes
    );
}

// Convert 12-hour time into minutes
function convertTimeToMinutes(timeText) {

    const match = timeText.match(/^(\d{1,2}):(\d{2})\s(AM|PM)$/i);

    if (!match) {
        return -1;
    }

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const period = match[3].toUpperCase();

    if (hours < 1 || hours > 12 || minutes > 59) {
        return -1;
    }

    if (period === "PM" && hours !== 12) {
        hours += 12;
    }

    if (period === "AM" && hours === 12) {
        hours = 0;
    }

    return hours * 60 + minutes;
}

// Check whether a room is already booked
function hasRoomConflict(day, room, time, excludeId = null) {

    const [newStart, newEnd] = time.split(" - ");

    const newStartMinutes = convertTimeToMinutes(newStart);
    const newEndMinutes = convertTimeToMinutes(newEnd);

    const existingLectures = db.prepare(`
        SELECT * FROM lectures
        WHERE day = ? AND LOWER(room) = LOWER(?)
    `).all(day, room);

    return existingLectures.some(lecture => {

        if (excludeId !== null && lecture.id === excludeId) {
            return false;
        }

        const [oldStart, oldEnd] = lecture.time.split(" - ");

        const oldStartMinutes = convertTimeToMinutes(oldStart);
        const oldEndMinutes = convertTimeToMinutes(oldEnd);

        return (
            newStartMinutes < oldEndMinutes &&
            oldStartMinutes < newEndMinutes
        );
    });
}

// Check whether an identical lecture already exists
function hasDuplicateLecture(
    day,
    subject,
    teacher,
    room,
    time,
    excludeId = null
) {

    const existingLecture = db.prepare(`
        SELECT id FROM lectures
        WHERE LOWER(TRIM(day)) = LOWER(?)
        AND LOWER(TRIM(subject)) = LOWER(?)
        AND LOWER(TRIM(teacher)) = LOWER(?)
        AND LOWER(TRIM(room)) = LOWER(?)
        AND LOWER(TRIM(time)) = LOWER(?)
        AND id != COALESCE(?, -1)
        LIMIT 1
    `).get(
        day,
        subject.trim(),
        teacher.trim(),
        room.trim(),
        time.trim(),
        excludeId
    );

    return Boolean(existingLecture);
}

// GET: Retrieve all lectures from SQLite
app.get("/api/classes", (req, res) => {
    try {
        const lectures = db.prepare(
            "SELECT * FROM lectures ORDER BY id ASC"
        ).all();

        res.json(lectures);

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve lectures.",
            error: error.message
        });
    }
});




 // POST: Add a new lecture to SQLite
app.post("/api/classes", (req, res) => {
    try {
        const { subject, teacher, room, day, time } = req.body;

        const section =
            typeof req.body.section === "string" &&
            req.body.section.trim()
                ? req.body.section.trim()
                : "Unassigned";

        const teacherEmail =
            typeof req.body.teacher_email === "string"
                ? req.body.teacher_email.trim()
                : "";

        // Validate required lecture fields
        if (
            typeof subject !== "string" ||
            typeof teacher !== "string" ||
            typeof room !== "string" ||
            typeof day !== "string" ||
            typeof time !== "string" ||
            !subject.trim() ||
            !teacher.trim() ||
            !room.trim() ||
            !day.trim() ||
            !time.trim()
        ) {
            return res.status(400).json({
                message: "All lecture fields are required and cannot contain only spaces."
            });
        }

        // Validate teacher email if provided
        if (teacherEmail) {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(teacherEmail)) {
                return res.status(400).json({
                    message: "Please provide a valid teacher email address."
                });
            }
        }

        // Validate lecture day
        const validDays = [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday"
        ];

        if (!validDays.includes(day.toLowerCase())) {
            return res.status(400).json({
                message: "Invalid lecture day."
            });
        }

        // Validate lecture time range
        if (!isValidTimeRange(time.trim())) {
            return res.status(400).json({
                message: "Invalid lecture time. End time must be later than start time."
            });
        }

        // Check room availability
        if (hasRoomConflict(
            day.toLowerCase(),
            room.trim(),
            time.trim()
        )) {
            return res.status(409).json({
                message: "Room conflict! This room is already booked during the selected time."
            });
        }

        // Check for duplicate lecture
        if (hasDuplicateLecture(
            day.toLowerCase(),
            subject,
            teacher,
            room,
            time
        )) {
            return res.status(409).json({
                message: "Duplicate lecture! This lecture already exists."
            });
        }

        // Insert lecture into SQLite
        const insertLecture = db.prepare(`
            INSERT INTO lectures (
                subject,
                teacher,
                room,
                day,
                time,
                section,
                teacher_email
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        const result = insertLecture.run(
            subject.trim(),
            teacher.trim(),
            room.trim(),
            day.toLowerCase(),
            time.trim(),
            section,
            teacherEmail.toLowerCase()
        );

        // Retrieve newly created lecture
        const newLecture = db.prepare(
            "SELECT * FROM lectures WHERE id = ?"
        ).get(result.lastInsertRowid);

        res.status(201).json({
            message: "Lecture added successfully!",
            lecture: newLecture
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to add lecture.",
            error: error.message
        });
    }
});




app.get("/", (req, res) => {
    res.json({
        message: "Smart University Timetable Backend is running!"
    });
});

const PORT = process.env.PORT || 5000;


 


 // PUT: Update an existing lecture in SQLite
app.put("/api/classes/:id", (req, res) => {
    try {
        const lectureId = Number(req.params.id);

        // Validate lecture ID
        if (!Number.isInteger(lectureId) || lectureId <= 0) {
            return res.status(400).json({
                message: "Invalid lecture ID."
            });
        }

        const { subject, teacher, room, day, time } = req.body;

        const section =
            typeof req.body.section === "string" &&
            req.body.section.trim()
                ? req.body.section.trim()
                : "Unassigned";

        const teacherEmail =
            typeof req.body.teacher_email === "string"
                ? req.body.teacher_email.trim()
                : "";

        // Validate required lecture fields
        if (
            typeof subject !== "string" ||
            typeof teacher !== "string" ||
            typeof room !== "string" ||
            typeof day !== "string" ||
            typeof time !== "string" ||
            !subject.trim() ||
            !teacher.trim() ||
            !room.trim() ||
            !day.trim() ||
            !time.trim()
        ) {
            return res.status(400).json({
                message: "All lecture fields are required and cannot contain only spaces."
            });
        }

        // Validate teacher email if provided
        if (teacherEmail) {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(teacherEmail)) {
                return res.status(400).json({
                    message: "Please provide a valid teacher email address."
                });
            }
        }

        // Validate lecture day
        const validDays = [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday"
        ];

        if (!validDays.includes(day.toLowerCase())) {
            return res.status(400).json({
                message: "Invalid lecture day."
            });
        }

        // Validate lecture time range
        if (!isValidTimeRange(time.trim())) {
            return res.status(400).json({
                message: "Invalid lecture time. End time must be later than start time."
            });
        }

        // Check room availability when updating
        if (hasRoomConflict(
            day.toLowerCase(),
            room.trim(),
            time.trim(),
            lectureId
        )) {
            return res.status(409).json({
                message: "Room conflict! This room is already booked during the selected time."
            });
        }

        // Check for duplicate lecture when updating
        if (hasDuplicateLecture(
            day.toLowerCase(),
            subject,
            teacher,
            room,
            time,
            lectureId
        )) {
            return res.status(409).json({
                message: "Duplicate lecture! This lecture already exists."
            });
        }

        // Update lecture in SQLite
        const updateLecture = db.prepare(`
            UPDATE lectures
            SET
                subject = ?,
                teacher = ?,
                room = ?,
                day = ?,
                time = ?,
                section = ?,
                teacher_email = ?
            WHERE id = ?
        `);

        const result = updateLecture.run(
            subject.trim(),
            teacher.trim(),
            room.trim(),
            day.toLowerCase(),
            time.trim(),
            section,
            teacherEmail.toLowerCase(),
            lectureId
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Lecture not found."
            });
        }

        const updatedLecture = db.prepare(
            "SELECT * FROM lectures WHERE id = ?"
        ).get(lectureId);

        res.json({
            message: "Lecture updated successfully!",
            lecture: updatedLecture
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to update lecture.",
            error: error.message
        });
    }
});





 // DELETE: Remove a lecture from SQLite
app.delete("/api/classes/:id", (req, res) => {
    try {
        const lectureId = Number(req.params.id);

        if (!Number.isInteger(lectureId) || lectureId <= 0) {
            return res.status(400).json({
                message: "Invalid lecture ID."
            });
        }

        const deleteLecture = db.prepare(
            "DELETE FROM lectures WHERE id = ?"
        );

        const result = deleteLecture.run(lectureId);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Lecture not found."
            });
        }

        res.json({
            message: "Lecture deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to delete lecture.",
            error: error.message
        });
    }
});

// POST: Register a new student
app.post("/api/students", (req, res) => {
    try {
        const { name, email, section } = req.body;

        // Validate required fields
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof section !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !section.trim()
        ) {
            return res.status(400).json({
                message: "Name, email, and section are required."
            });
        }

        // Validate email format
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email.trim())) {
            return res.status(400).json({
                message: "Please provide a valid email address."
            });
        }

        // Insert student into SQLite
        const insertStudent = db.prepare(`
            INSERT INTO students (name, email, section)
            VALUES (?, ?, ?)
        `);

        const result = insertStudent.run(
            name.trim(),
            email.trim().toLowerCase(),
            section.trim()
        );

        res.status(201).json({
            message: "Student registered successfully!",
            student: {
                id: result.lastInsertRowid,
                name: name.trim(),
                email: email.trim().toLowerCase(),
                section: section.trim()
            }
        });

    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "A student with this email already exists."
            });
        }

        res.status(500).json({
            message: "Failed to register student.",
            error: error.message
        });
    }
});

// GET: Retrieve all registered students
app.get("/api/students", (req, res) => {
    try {
        const students = db.prepare(
            "SELECT * FROM students ORDER BY id ASC"
        ).all();

        res.json(students);

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve students.",
            error: error.message
        });
    }
});

// GET: Retrieve students by section
app.get("/api/students/section/:section", (req, res) => {
    try {
        const section = req.params.section.trim();

        if (!section) {
            return res.status(400).json({
                message: "Section is required."
            });
        }

        const students = db.prepare(`
            SELECT * FROM students
            WHERE LOWER(section) = LOWER(?)
            ORDER BY id ASC
        `).all(section);

        res.json(students);

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve students by section.",
            error: error.message
        });
    }
});


// DELETE: Remove a student from SQLite
app.delete("/api/students/:id", (req, res) => {
    try {
        const studentId = Number(req.params.id);

        if (!Number.isInteger(studentId) || studentId <= 0) {
            return res.status(400).json({
                message: "Invalid student ID."
            });
        }

        const deleteStudent = db.prepare(
            "DELETE FROM students WHERE id = ?"
        );

        const result = deleteStudent.run(studentId);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Student not found."
            });
        }

        res.json({
            message: "Student deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to delete student.",
            error: error.message
        });
    }
});

// PUT: Update student information
app.put("/api/students/:id", (req, res) => {
    try {
        const studentId = Number(req.params.id);

        if (!Number.isInteger(studentId) || studentId <= 0) {
            return res.status(400).json({
                message: "Invalid student ID."
            });
        }

        const { name, email, section } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof section !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !section.trim()
        ) {
            return res.status(400).json({
                message: "Name, email, and section are required."
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email.trim())) {
            return res.status(400).json({
                message: "Please provide a valid email address."
            });
        }

        const updateStudent = db.prepare(`
            UPDATE students
            SET name = ?, email = ?, section = ?
            WHERE id = ?
        `);

        const result = updateStudent.run(
            name.trim(),
            email.trim().toLowerCase(),
            section.trim(),
            studentId
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Student not found."
            });
        }

        const updatedStudent = db.prepare(
            "SELECT * FROM students WHERE id = ?"
        ).get(studentId);

        res.json({
            message: "Student updated successfully!",
            student: updatedStudent
        });

    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "This email address is already registered."
            });
        }

        res.status(500).json({
            message: "Failed to update student.",
            error: error.message
        });
    }
});


// Start Google OAuth authorization
app.get("/auth/google", (req, res) => {

    const state = crypto.randomBytes(32).toString("hex");

    oauthStates.set(state, Date.now());

    const authorizationUrl = getAuthorizationUrl(state);

    res.redirect(authorizationUrl);

});

// Handle Google OAuth callback
app.get("/auth/google/callback", async (req, res) => {

    try {

        const { code, state, error } = req.query;

        if (error) {
            return res.status(400).send(
                "Google authorization was denied."
            );
        }

        if (!code || !state || !oauthStates.has(state)) {
            return res.status(400).send(
                "Invalid OAuth authorization request."
            );
        }

        const stateTime = oauthStates.get(state);

        oauthStates.delete(state);

        // Reject expired authorization requests
        if (Date.now() - stateTime > 10 * 60 * 1000) {
            return res.status(400).send(
                "OAuth authorization request expired."
            );
        }

        // Exchange authorization code for tokens
        const tokens = await getTokensFromCode(code);

        // Save tokens in the OAuth client
        oauth2Client.setCredentials(tokens);

        // Save tokens locally
        const tokenPath = path.join(
            __dirname,
            ".tokens.json"
        );

        fs.writeFileSync(
            tokenPath,
            JSON.stringify(tokens, null, 2),
            { mode: 0o600 }
        );

        res.send(
            "Google authorization successful! Gmail access is configured."
        );

    } catch (error) {

        console.error(
            "Google OAuth error:",
            error.message
        );

        res.status(500).send(
            "Google authorization failed. Check the backend terminal."
        );

    }

});


app.listen(PORT, () => {

    console.log(`Server running on port ${PORT}`);

    // Start automatic notification schedules
    startNotificationScheduler();

});
