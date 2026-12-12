
// Enable notifications only inside this test process
process.env.NOTIFICATIONS_ENABLED = "true";

const {
    sendTeacherReminders,
    hasNotificationBeenSent
} = require("./notification-scheduler");

const db = require("./database");

async function testTeacherReminderSuccess() {

    console.log("Testing successful teacher reminder...\n");

    // Thursday, December 24, 2099, at 7 AM Pakistan time
    const testDate = new Date("2099-12-24T02:00:00Z");

    // Mock sender: never sends a real email
    async function mockEmailSender(email) {

        console.log("Mock teacher reminder prepared:");
        console.log("Subject:", email.subject);

        return {
            id: "mock-teacher-message-001"
        };

    }

    try {

        // First reminder attempt
        const firstResults = await sendTeacherReminders(
            "today",
            testDate,
            mockEmailSender
        );

        console.log("\nFirst attempt:");
        console.log(firstResults);

        // Second reminder attempt
        const secondResults = await sendTeacherReminders(
            "today",
            testDate,
            mockEmailSender
        );

        console.log("\nSecond attempt:");
        console.log(secondResults);

        // Verify notification log
        const recorded = hasNotificationBeenSent(
            9,
            "teacher_today_reminder",
            "2099-12-24",
            "noman@gmail.com"
        );

        console.log("\nTeacher reminder recorded:", recorded);

    } catch (error) {

        console.error("Test failed:", error.message);

    } finally {

        db.close();

    }

}

testTeacherReminderSuccess();
