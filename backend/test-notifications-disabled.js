const {
    sendStudentNotifications,
    sendTeacherReminders
} = require("./notification-scheduler");

const db = require("./database");

async function testDisabledNotifications() {

    console.log("Testing notification safety switch...\n");

    const testDate = new Date("2026-12-14T05:00:00Z");

    // This sender must never be called while notifications are disabled.
    async function mockEmailSender(email) {

        console.log("ERROR: Mock sender was called!");
        console.log(email);

    }

    const studentResults = await sendStudentNotifications(
        testDate,
        mockEmailSender
    );

    const teacherResults = await sendTeacherReminders(
        "tomorrow",
        testDate,
        mockEmailSender
    );

    console.log("\nStudent results:", studentResults);
    console.log("Teacher results:", teacherResults);

    console.log("\nSafety test completed.");

    db.close();

}

testDisabledNotifications();