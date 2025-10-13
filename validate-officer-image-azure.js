/**
 * Validation script for Officer Image Upload functionality
 * Run this script to validate that the Azure Officer Blob Service is set up correctly
 */

import dotenv from 'dotenv';
import azureOfficerBlobService from './services/azureOfficerBlobService.js';

// Load environment variables
dotenv.config();

console.log('🔍 Validating Officer Image Upload Setup...\n');

// Test 1: Check environment variables
console.log('1. Checking Environment Variables:');
console.log('   AZURE_STORAGE_CONNECTION_STRING:', process.env.AZURE_STORAGE_CONNECTION_STRING ? '✅ Set' : '❌ Not set');
console.log('   AZURE_OFFICER_CONTAINER_NAME:', process.env.AZURE_OFFICER_CONTAINER_NAME || 'officers (default)');

// Test 2: Check Azure connection
console.log('\n2. Testing Azure Connection:');
try {
    await azureOfficerBlobService.ensureContainerExists();
    console.log('   ✅ Azure connection successful');
    console.log('   ✅ Officer container created/verified');
} catch (error) {
    console.log('   ❌ Azure connection failed:', error.message);
    process.exit(1);
}

// Test 3: Check file listing (should be empty for new setup)
console.log('\n3. Testing Container Access:');
try {
    const files = await azureOfficerBlobService.listFiles();
    console.log(`   ✅ Container accessible (${files.length} files found)`);
} catch (error) {
    console.log('   ❌ Container access failed:', error.message);
}

console.log('\n🎉 Officer Image Upload setup validation completed!');
console.log('\nNext steps:');
console.log('1. Start your server: npm start');
console.log('2. Import the Postman collection: postman-collection-officer-image-upload.json');
console.log('3. Import the environment: postman-environment.json');
console.log('4. Run the officer image upload tests');

console.log('\n📋 Test checklist:');
console.log('□ Create admin officer with profile picture');
console.log('□ Create agri officer with profile picture');  
console.log('□ Update officer profile picture');
console.log('□ Test dedicated profile picture upload endpoint');
console.log('□ Verify file validation (invalid file types)');
console.log('□ Verify authorization requirements');