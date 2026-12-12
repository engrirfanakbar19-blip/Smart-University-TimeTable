// Enable notifications only inside this test process
process.env.NOTIFICATIONS_ENABLED = "true";

const {
    sendStudentNotifications,
    hasNotificationBeenSent
} = require("./notification-scheduler");

const db = require("./database");

async function testStudentNotificationSuccess() {

    console.log("Testing successful student notification...\n");

    // Thursday, December 17, 2099, at 8 AM Pakistan time
    const testDate = new Date("2099-12-17T03:00:00Z");

    // Mock sender: never sends a real email
    async function mockEmailSender(email) {

        console.log("Mock email prepared:");
        console.log("Subject:", email.subject);

        return {
            id: "mock-student-message-001"
        };

    }

    try {

        // First notification attempt
        const firstResults = await sendStudentNotifications(
            testDate,
            mockEmailSender
        );

        console.log("\nFirst attempt:");
        console.log(firstResults);

        // Second notification attempt
        const secondResults = await sendStudentNotifications(
            testDate,
            mockEmailSender
        );

        console.log("\nSecond attempt:");
        console.log(secondResults);

        // Verify notification log
        const recorded = hasNotificationBeenSent(
            9,
            "student_lecture_start",
            "2099-12-17",
            "irfan@gmail.com"
        );

        console.log("\nNotification recorded:", recorded);

    } catch (error) {

        console.error("Test failed:", error.message);

    } finally {

        db.close();

    }

}

testStudentNotificationSuccess();