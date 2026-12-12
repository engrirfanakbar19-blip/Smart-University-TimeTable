const {
    getAllLectures,
    getStudentsBySection,
    buildStudentNotificationEmail
} = require("./notification-scheduler");

console.log("Testing student email content...\n");

// Find DAA lecture
const lecture = getAllLectures().find(
    item => item.subject === "DAA"
);

if (!lecture) {

    console.log("DAA lecture not found.");

} else {

    // Get students in the exact section
    const students = getStudentsBySection(
        lecture.section
    );

    if (students.length === 0) {

        console.log("No students registered in this section.");

    } else {

        const student = students[0];

        const email = buildStudentNotificationEmail(
            lecture,
            student
        );

        console.log("Recipient:", email.to);
        console.log("Subject:", email.subject);

        console.log("\nEmail text:");
        console.log(email.text);

        console.log("\nHTML email content prepared:",
            Boolean(email.html)
        );

    }

}

// Close database connection
require("./database").close();