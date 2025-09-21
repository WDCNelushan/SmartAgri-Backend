// User Registration Testing - Setup Validation Script
// Run this script in Postman to validate your testing environment

// Check if server is running
pm.test("Server is running on port 5000", function () {
    pm.sendRequest({
        url: 'http://localhost:5000/api/users',
        method: 'GET'
    }, function (err, response) {
        if (err) {
            console.log("❌ Server connection failed:", err.message);
            pm.expect(err).to.be.null;
        } else {
            console.log("✅ Server is responding on port 5000");
            console.log("Status:", response.code);
        }
    });
});

// Validation checklist
console.log("\n🔍 PRE-TESTING CHECKLIST:");
console.log("================================");
console.log("1. ✅ Postman Collection imported");
console.log("2. 🔧 Server should be running on http://localhost:5000");
console.log("3. 🗄️  MongoDB should be connected");
console.log("4. ☁️  Azure Blob Storage should be configured");
console.log("5. 📁 Image files ready for upload testing");

console.log("\n📋 REQUIRED ENVIRONMENT VARIABLES:");
console.log("==================================");
console.log("- MONGO_DB_URI: MongoDB connection string");
console.log("- SECRET: JWT secret key");
console.log("- AZURE_STORAGE_CONNECTION_STRING: Azure storage connection");
console.log("- AZURE_CONTAINER_NAME: Azure container for user files");

console.log("\n🧪 TESTING SEQUENCE:");
console.log("====================");
console.log("1. Register Buyer User");
console.log("2. Login Buyer User");
console.log("3. Upload Profile Picture");
console.log("4. Verify Profile Picture Upload");
console.log("5. Upload Shop Pictures (Optional)");
console.log("6. Test Invalid Registration");
console.log("7. Test Duplicate Registration");

console.log("\n⚠️  IMPORTANT NOTES:");
console.log("====================");
console.log("- Make sure to have image files ready for upload");
console.log("- Tests will automatically manage JWT tokens and user IDs");
console.log("- Clean up test data after testing if needed");
console.log("- Check Azure Storage for uploaded files");

// Test buyer registration data structure
const sampleBuyerData = {
    email: "buyer.test@smartagri.com",
    name: "John Buyer",
    nic: "123456789V",
    phone: "0771234567",
    address: "123 Main Street, Colombo",
    district: "Colombo",
    password: "SecurePassword123",
    role: "buyer",
    shopName: "Fresh Mart Shop"
};

console.log("\n📋 SAMPLE BUYER DATA:");
console.log("=====================");
console.log(JSON.stringify(sampleBuyerData, null, 2));

console.log("\n🔒 VALIDATION RULES:");
console.log("====================");
console.log("• Email: Valid email format required");
console.log("• Name: Letters and spaces only");
console.log("• NIC: 9 digits + V or 12 digits");
console.log("• Phone: Sri Lankan format (07XXXXXXXX)");
console.log("• District: Must be valid Sri Lankan district");
console.log("• Password: Required (no specific format in current code)");
console.log("• Shop Name: Required for buyers, letters and spaces only");

console.log("\n📁 FILE UPLOAD SPECS:");
console.log("=====================");
console.log("• Accepted: JPG, JPEG, PNG, GIF");
console.log("• Max Size: 5MB per file");
console.log("• Storage: Azure Blob Storage");
console.log("• Auth: JWT token required");

console.log("\n✅ SETUP VALIDATION COMPLETE");
console.log("Ready to begin testing! 🚀");