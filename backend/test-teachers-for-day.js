const {
    getTeachersWithLecturesForDay
} = require("./notification-scheduler");

console.log("Testing teacher grouping...\n");

const teachers = getTeachersWithLecturesForDay(
    "thursday"
);

console.log("Teachers with Thursday lectures:", teachers.length);

teachers.forEach(teacher => {

    console.log("\nTeacher:", teacher.teacherName);
    console.log("Email:", teacher.teacherEmail);
    console.log("Lectures:", teacher.lectures.length);

    teacher.lectures.forEach(lecture => {
        console.log("Subject:", lecture.subject);
    });

});

const saturdayTeachers = getTeachersWithLecturesForDay(
    "saturday"
);

console.log(
    "\nTeachers with Saturday lectures:",
    saturdayTeachers.length
);

require("./database").close();