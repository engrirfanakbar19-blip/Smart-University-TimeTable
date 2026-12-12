const cron = require("node-cron");
const db = require("./database");

const {
    sendEmail
} = require("./email-service");

// Scheduler timezone
const TIMEZONE = "Asia/Karachi";

// Convert a time such as 10:00 AM into minutes after midnight
function convertTimeToMinutes(timeValue) {

    const match = timeValue.match(
        /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i
    );

    if (!match) {
        return null;
    }

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const period = match[3].toUpperCase();

    // Validate time values
    if (
        hours < 1 ||
        hours > 12 ||
        minutes < 0 ||
        minutes > 59
    ) {
        return null;
    }

    // Convert to 24-hour format
    hours = hours % 12;

    if (period === "PM") {
        hours += 12;
    }

    return (hours * 60) + minutes;

}

// Get the starting time of a lecture
function getLectureStartMinutes(lectureTime) {

    if (typeof lectureTime !== "string") {
        return null;
    }

    const timeParts = lectureTime.split("-");

    if (timeParts.length !== 2) {
        return null;
    }

    return convertTimeToMinutes(
        timeParts[0].trim()
    );

}

// Normalize a weekday name
function normalizeDay(day) {

    if (typeof day !== "string") {
        return "";
    }

    return day.trim().toLowerCase();

}

// Check whether a day is a university working day
function isWeekday(day) {

    const normalizedDay = normalizeDay(day);

    const weekdays = [
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday"
    ];

    return weekdays.includes(normalizedDay);

}

// Get the current date and time in Pakistan
function getScheduleContext(date = new Date()) {

    const parts = new Intl.DateTimeFormat("en-US", {

        timeZone: TIMEZONE,
        weekday: "long",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"

    }).formatToParts(date);

    // Convert date parts into an object
    const values = {};

    parts.forEach(part => {

        if (part.type !== "literal") {
            values[part.type] = part.value;
        }

    });

    // Prepare scheduler information
    return {

        day: normalizeDay(values.weekday),

        date:
            values.year +
            "-" +
            values.month +
            "-" +
            values.day,

        minutes:
            (Number(values.hour) * 60) +
            Number(values.minute)

    };

}

// Get tomorrow's schedule context in Pakistan timezone
function getTomorrowContext(date = new Date()) {

    const todayContext = getScheduleContext(date);

    // Create a date using the current Pakistan calendar date
    const tomorrowDate = new Date(
        `${todayContext.date}T12:00:00Z`
    );

    // Move forward by one calendar day
    tomorrowDate.setUTCDate(
        tomorrowDate.getUTCDate() + 1
    );

    // Convert tomorrow's date into schedule context
    return getScheduleContext(tomorrowDate);

}

// Find lectures starting at the current Pakistan time
function getLecturesStartingNow(date = new Date()) {

    // Get current Pakistan date and time
    const context = getScheduleContext(date);

    // Do not process weekend lectures
    if (!isWeekday(context.day)) {
        return [];
    }

    // Find lectures matching today's weekday and current time
    const matchingLectures = getAllLectures().filter(
        lecture => {

            const lectureDay = normalizeDay(lecture.day);

            const lectureStart = getLectureStartMinutes(
                lecture.time
            );

            return (
                lectureDay === context.day &&
                lectureStart === context.minutes
            );

        }
    );

    return matchingLectures;

}

// Get students eligible for a lecture-start notification
function getStudentsToNotify(lecture, notificationDate) {

    // Do not notify students for unassigned sections
    if (
        !lecture.section ||
        lecture.section.trim().toLowerCase() === "unassigned"
    ) {
        return [];
    }

    // Get students registered in the exact lecture section
    const students = getStudentsBySection(lecture.section);

    // Exclude students without valid email addresses
    // and students already notified for this lecture
    return students.filter(student => {

        if (
            !student.email ||
            !student.email.trim()
        ) {
            return false;
        }

        return !hasNotificationBeenSent(
            lecture.id,
            "student_lecture_start",
            notificationDate,
            student.email.trim().toLowerCase()
        );

    });

}

// Prepare a student lecture notification email
function buildStudentNotificationEmail(lecture, student) {

    const subject = `Lecture Starting Now: ${lecture.subject}`;

    const text = `
Hello ${student.name},

Your scheduled lecture is starting now.

Lecture Details:

Subject: ${lecture.subject}
Teacher: ${lecture.teacher}
Room: ${lecture.room}
Day: ${lecture.day}
Time: ${lecture.time}
Section: ${lecture.section}

Please proceed to your classroom.

Smart University Timetable System
`;

    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
            <h2>Lecture Starting Now</h2>

            <p>Hello ${student.name},</p>

            <p>Your scheduled lecture is starting now.</p>

            <h3>Lecture Details</h3>

            <ul>
                <li><strong>Subject:</strong> ${lecture.subject}</li>
                <li><strong>Teacher:</strong> ${lecture.teacher}</li>
                <li><strong>Room:</strong> ${lecture.room}</li>
                <li><strong>Day:</strong> ${lecture.day}</li>
                <li><strong>Time:</strong> ${lecture.time}</li>
                <li><strong>Section:</strong> ${lecture.section}</li>
            </ul>

            <p>Please proceed to your classroom.</p>

            <p>Smart University Timetable System</p>
        </div>
    `;

    return {
        to: student.email,
        subject,
        text,
        html
    };

}

// Prepare student notifications for lectures starting now
function prepareStudentNotifications(date = new Date()) {

    const lectures = getLecturesStartingNow(date);

    const notifications = [];

    lectures.forEach(lecture => {

        const students = getStudentsToNotify(
            lecture,
            getScheduleContext(date).date
        );

        students.forEach(student => {

            const email = buildStudentNotificationEmail(
                lecture,
                student
            );

            notifications.push({
                lectureId: lecture.id,
                studentName: student.name,
                studentEmail: student.email,
                subject: lecture.subject,
                email: email
            });

        });

    });

    return notifications;

}

// Send prepared student notifications
async function sendStudentNotifications(
    date = new Date(),
    emailSender = sendEmail
) {
        // Prevent email delivery unless explicitly enabled
    if (process.env.NOTIFICATIONS_ENABLED !== "true") {
        console.log("Student notifications are disabled.");
        return [];
    }

    const notifications = prepareStudentNotifications(date);

    const notificationDate = getScheduleContext(date).date;

    const results = [];

    for (const notification of notifications) {

        try {

            // Send the email
            await emailSender(notification.email);

            // Record only after successful delivery
            recordNotificationSent(
                notification.lectureId,
                "student_lecture_start",
                notificationDate,
                notification.studentEmail.trim().toLowerCase()
            );

            results.push({
                recipient: notification.studentEmail,
                status: "sent"
            });

        } catch (error) {

            console.error(
                "Student notification failed:",
                error.message
            );

            results.push({
                recipient: notification.studentEmail,
                status: "failed"
            });

        }

    }

    return results;

}

// Get a teacher's lectures for a specific weekday
function getTeacherLecturesForDay(day, teacherEmail) {

    // Normalize the requested weekday
    const requestedDay = normalizeDay(day);

    // Validate weekday
    if (!isWeekday(requestedDay)) {
        return [];
    }

    // Validate teacher email
    if (
        typeof teacherEmail !== "string" ||
        !teacherEmail.trim()
    ) {
        return [];
    }

    const normalizedEmail = teacherEmail
        .trim()
        .toLowerCase();

    // Return only lectures assigned to this teacher
    return getAllLectures().filter(lecture => {

        return (
            normalizeDay(lecture.day) === requestedDay &&
            typeof lecture.teacher_email === "string" &&
            lecture.teacher_email.trim().toLowerCase() === normalizedEmail
        );

    });

}

// Get all teachers who have lectures on a specific weekday
function getTeachersWithLecturesForDay(day) {

    const requestedDay = normalizeDay(day);

    if (!isWeekday(requestedDay)) {
        return [];
    }

    const lectures = getAllLectures().filter(lecture => {

        return (
            normalizeDay(lecture.day) === requestedDay &&
            typeof lecture.teacher_email === "string" &&
            lecture.teacher_email.trim() !== ""
        );

    });

    // Group lectures by teacher email
    const teachers = {};

    lectures.forEach(lecture => {

        const email = lecture.teacher_email
            .trim()
            .toLowerCase();

        if (!teachers[email]) {

            teachers[email] = {
                teacherEmail: email,
                teacherName: lecture.teacher,
                lectures: []
            };

        }

        teachers[email].lectures.push(lecture);

    });

    return Object.values(teachers);

}

// Get teachers with lectures that still need a reminder
function getTeachersNeedingReminder(
    day,
    reminderType,
    targetDate
) 

{

    const teachers = getTeachersWithLecturesForDay(day);

    const notificationType = reminderType === "today"
        ? "teacher_today_reminder"
        : "teacher_tomorrow_reminder";

    return teachers.map(teacher => {

        const pendingLectures = teacher.lectures.filter(
            lecture => {

                return !hasNotificationBeenSent(
                    lecture.id,
                    notificationType,
                    targetDate,
                    teacher.teacherEmail
                );

            }
        );

        return {
            ...teacher,
            lectures: pendingLectures
        };

    }).filter(teacher => teacher.lectures.length > 0);

}

// Prepare teacher reminders for a specific day
function prepareTeacherReminders(
    reminderType,
    date = new Date()
) {

    const isToday = reminderType === "today";
    const scheduleContext = isToday
        ? getScheduleContext(date)
        : getTomorrowContext(date);

    // Do not prepare reminders for weekends
    if (!isWeekday(scheduleContext.day)) {
        return [];
    }

    const teachers = getTeachersNeedingReminder(
        scheduleContext.day,
        reminderType,
        scheduleContext.date
    );

    // Build one email for each teacher
    return teachers.map(teacher => {

        const email = buildTeacherReminderEmail(
            teacher.teacherEmail,
            teacher.lectures,
            reminderType,
            scheduleContext.date
        );

        return {
            teacherName: teacher.teacherName,
            teacherEmail: teacher.teacherEmail,
            lectureCount: teacher.lectures.length,
            lectures: teacher.lectures,
            email: email
        };

    });

}

// Send prepared teacher reminders
async function sendTeacherReminders(
    reminderType,
    date = new Date(),
    emailSender = sendEmail
) {
        // Prevent email delivery unless explicitly enabled
    if (process.env.NOTIFICATIONS_ENABLED !== "true") {
        console.log("Teacher reminders are disabled.");
        return [];
    }

    const reminders = prepareTeacherReminders(
        reminderType,
        date
    );

    const scheduleContext = reminderType === "today"
        ? getScheduleContext(date)
        : getTomorrowContext(date);

    const notificationType = reminderType === "today"
        ? "teacher_today_reminder"
        : "teacher_tomorrow_reminder";

    const results = [];

    for (const reminder of reminders) {

        try {

            // Send one email containing the teacher's lectures
            await emailSender(reminder.email);

            // Record each lecture after successful sending
            for (const lecture of reminder.lectures) {

                recordNotificationSent(
                    lecture.id,
                    notificationType,
                    scheduleContext.date,
                    reminder.teacherEmail
                );

            }

            results.push({
                teacher: reminder.teacherName,
                status: "sent",
                lectureCount: reminder.lectureCount
            });

        } catch (error) {

            console.error(
                "Teacher reminder failed:",
                error.message
            );

            results.push({
                teacher: reminder.teacherName,
                status: "failed"
            });

        }

    }

    return results;

}

// Build teacher reminder email content
function buildTeacherReminderEmail(
    teacherEmail,
    teacherLectures,
    reminderType,
    targetDate
) {

    const isToday = reminderType === "today";

    const subject = isToday
        ? "Today's Teaching Schedule"
        : "Tomorrow's Teaching Schedule";

    const heading = isToday
        ? "Your Teaching Schedule for Today"
        : "Your Teaching Schedule for Tomorrow";

    const lectureDetails = teacherLectures.map(
        (lecture, index) => {

            return `${index + 1}. ${lecture.subject}
Teacher: ${lecture.teacher}
Room: ${lecture.room}
Time: ${lecture.time}
Section: ${lecture.section}`;

        }
    ).join("\n\n");

    const text = `
Hello,

${heading}

Date: ${targetDate}

${lectureDetails}

Regards,
Smart University Timetable System
`;

    const htmlLectures = teacherLectures.map(
        (lecture, index) => {

            return `
                <div style="margin-bottom: 15px;">
                    <h3>${index + 1}. ${lecture.subject}</h3>
                    <p><strong>Teacher:</strong> ${lecture.teacher}</p>
                    <p><strong>Room:</strong> ${lecture.room}</p>
                    <p><strong>Time:</strong> ${lecture.time}</p>
                    <p><strong>Section:</strong> ${lecture.section}</p>
                </div>
            `;

        }
    ).join("");

    const html = `
        <h2>${heading}</h2>
        <p><strong>Date:</strong> ${targetDate}</p>
        ${htmlLectures}
        <p>Regards,<br>
        Smart University Timetable System</p>
    `;

    return {
        to: teacherEmail,
        subject: subject,
        text: text,
        html: html
    };

}

// Get all lectures
function getAllLectures() {

    return db.prepare(`
        SELECT *
        FROM lectures
    `).all();

}

// Get all registered students
function getAllStudents() {

    return db.prepare(`
        SELECT *
        FROM students
    `).all();

}

// Get students belonging to an exact section
function getStudentsBySection(section) {

    return db.prepare(`
        SELECT *
        FROM students
        WHERE section = ?
    `).all(section);

}

// Check whether a notification was already sent
function hasNotificationBeenSent(
    lectureId,
    notificationType,
    notificationDate,
    recipientEmail
) {

    const existingNotification = db.prepare(`
        SELECT id
        FROM notification_logs
        WHERE lecture_id = ?
        AND notification_type = ?
        AND notification_date = ?
        AND recipient_email = ?
    `).get(
        lectureId,
        notificationType,
        notificationDate,
        recipientEmail
    );

    return Boolean(existingNotification);

}

// Record a successfully sent notification
function recordNotificationSent(
    lectureId,
    notificationType,
    notificationDate,
    recipientEmail
) {

    return db.prepare(`
        INSERT OR IGNORE INTO notification_logs (
            lecture_id,
            notification_type,
            notification_date,
            recipient_email
        )
        VALUES (?, ?, ?, ?)
    `).run(
        lectureId,
        notificationType,
        notificationDate,
        recipientEmail
    );

}

// Start automatic notification schedules
function startNotificationScheduler() {

        // Prevent overlapping student notification checks
    let studentCheckRunning = false;

    // Prevent overlapping teacher reminder checks
    let teacherTodayRunning = false;
    let teacherTomorrowRunning = false;

    console.log("Starting notification scheduler...");

    // Student notifications: check every minute
    cron.schedule(
        "* * * * *",
        async () => {

            console.log("Checking lectures starting now...");

            await sendStudentNotifications();

        },
        {
            timezone: TIMEZONE
        }
    );

    // Teacher reminders: today's schedule at 7 AM
    cron.schedule(
        "0 7 * * 1-5",
        async () => {

   if (teacherTodayRunning) {
    console.log("Previous today's teacher reminder is still running.");
    return;
}

teacherTodayRunning = true;

try {

    console.log("Sending today's teacher reminders...");

    await sendTeacherReminders("today");

} catch (error) {

    console.error(
        "Today's teacher reminder error:",
        error.message
    );

} finally {

    teacherTodayRunning = false;

}

},
        {
            timezone: TIMEZONE
        }
    );

    // Teacher reminders: tomorrow's schedule at 8 PM
    cron.schedule(
        "0 20 * * 1-5",
        async () => {

    if (teacherTomorrowRunning) {
        console.log("Previous tomorrow's teacher reminder is still running.");
        return;
    }

    teacherTomorrowRunning = true;

    try {

        console.log("Sending tomorrow's teacher reminders...");

        await sendTeacherReminders("tomorrow");

    } catch (error) {

        console.error(
            "Tomorrow's teacher reminder error:",
            error.message
        );

    } finally {

        teacherTomorrowRunning = false;

    }

},
        {
            timezone: TIMEZONE
        }
    );

    console.log("Notification schedules registered successfully!");

}

// Export scheduler functions
module.exports = {
    getAllLectures,
    getAllStudents,
    getStudentsBySection,
    hasNotificationBeenSent,
    recordNotificationSent,
    convertTimeToMinutes,
    getLectureStartMinutes,
    normalizeDay,
    isWeekday,
    getScheduleContext,
    getLecturesStartingNow,
    getStudentsToNotify,
    buildStudentNotificationEmail,
    getTeacherLecturesForDay,
    buildTeacherReminderEmail,
    getTomorrowContext,
    getTeachersWithLecturesForDay,
    getTeachersNeedingReminder,
    prepareTeacherReminders,
    prepareStudentNotifications,
    sendStudentNotifications,
    sendTeacherReminders,
    startNotificationScheduler,
    TIMEZONE
};