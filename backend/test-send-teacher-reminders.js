const {
    sendTeacherReminders
} = require("./notification-scheduler");

const db = require("./database");

async function testTeacherReminders() {

    console.log("Testing teacher reminder sending...\n");

    // Monday, December 14, 2026, at 10 AM Pakistan time
    // Tomorrow is Tuesday, December 15.
    const testDate = new Date("2026-12-14T05:00:00Z");

    // Mock sender: no real email will be sent.
    async function mockEmailSender(email) {

        console.log("Mock recipient:", email.to);
        console.log("Mock subject:", email.subject);

        return {
            id: "mock-teacher-message-001"
        };

    }

    try {

        const results = await sendTeacherReminders(
            "tomorrow",
            testDate,
            mockEmailSender
        );

        console.log("\nTeacher reminder results:");
        console.log(results);

    } catch (error) {

        console.error("Test failed:", error.message);

    } finally {

        db.close();

    }

}

testTeacherReminders();