const {
    getTeachersNeedingReminder,
    hasNotificationBeenSent,
    recordNotificationSent
} = require("./notification-scheduler");

const db = require("./database");

console.log("Testing teacher reminder eligibility...\n");

const testDate = "2099-12-17";
const notificationType = "teacher_today_reminder";

const teachers = getTeachersNeedingReminder(
    "thursday",
    "today",
    testDate
);

console.log("Teachers needing reminder:", teachers.length);

teachers.forEach(teacher => {
    console.log("Teacher:", teacher.teacherName);
    console.log("Pending lectures:", teacher.lectures.length);
});

// Use a future test date so this test does not affect actual reminders.
const lectureId = teachers[0]?.lectures[0]?.id;
const teacherEmail = teachers[0]?.teacherEmail;

if (lectureId && teacherEmail) {

    console.log(
        "\nBefore recording:",
        hasNotificationBeenSent(
            lectureId,
            notificationType,
            testDate,
            teacherEmail
        )
    );

    recordNotificationSent(
        lectureId,
        notificationType,
        testDate,
        teacherEmail
    );

    console.log(
        "After recording:",
        hasNotificationBeenSent(
            lectureId,
            notificationType,
            testDate,
            teacherEmail
        )
    );

    const updatedTeachers = getTeachersNeedingReminder(
        "thursday",
        "today",
        testDate
    );

    console.log(
        "Teachers still needing reminder:",
        updatedTeachers.length
    );

}

db.close();