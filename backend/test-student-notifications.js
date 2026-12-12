const {
    getAllLectures,
    getStudentsToNotify
} = require("./notification-scheduler");

console.log("Testing student notification eligibility...\n");

// Find the DAA lecture
const lecture = getAllLectures().find(
    item => item.subject === "DAA"
);

if (!lecture) {

    console.log("DAA lecture not found.");

} else {

    const notificationDate = "2026-12-17";

    console.log("Subject:", lecture.subject);
    console.log("Section:", lecture.section);

    const eligibleStudents = getStudentsToNotify(
        lecture,
        notificationDate
    );

    console.log(
        "Eligible students:",
        eligibleStudents.length
    );

    eligibleStudents.forEach(student => {

        console.log("Student:", student.name);
        console.log("Eligible for notification: Yes");

    });

}

// Close database connection
require("./database").close();