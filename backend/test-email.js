const {
    verifyEmailConnection
} = require("./email-service");

// Test Gmail OAuth2 connection
async function testEmail() {

    console.log("Testing Gmail OAuth2 connection...");

    const isConnected = await verifyEmailConnection();

    if (isConnected) {

        console.log("Gmail connection test passed!");

    } else {

        console.log("Gmail connection test failed.");

    }

}

testEmail();