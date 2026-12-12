const {
    getTeacherLecturesForDay
} = require("./notification-scheduler");

console.log("Testing teacher lecture selection...\n");

// Test teacher's assigned lectures
const teacherEmail = "noman@gmail.com";

const lectures = getTeacherLecturesForDay(
    "thursday",
    teacherEmail
);

console.log("Teacher email:", teacherEmail);
console.log("Assigned lectures:", lectures.length);

lectures.forEach(lecture => {

    console.log("Subject:", lecture.subject);
    console.log("Teacher:", lecture.teacher);
    console.log("Day:", lecture.day);
    console.log("Time:", lecture.time);
    console.log("Room:", lecture.room);

    console.log("-----------------------------");

});

// Test weekend rejection
const weekendLectures = getTeacherLecturesForDay(
    "saturday",
    teacherEmail
);

console.log(
    "Saturday lectures:",
    weekendLectures.length
);

// Close database connection
require("./database").close();