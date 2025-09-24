import azureControlPriceBlobService from './services/azureControlPriceBlobService.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

console.log('🔧 ControlPrice Azure Integration Validation');
console.log('==========================================');

async function validateAzureSetup() {
    try {
        console.log('✅ Testing Azure connection...');
        
        // Test 1: Check environment variables
        if (!process.env.AZURE_STORAGE_CONNECTION_STRING) {
            throw new Error('AZURE_STORAGE_CONNECTION_STRING not found in environment variables');
        }
        console.log('✅ Azure connection string found');
        
        // Test 2: Ensure container exists
        await azureControlPriceBlobService.ensureContainerExists();
        console.log('✅ "controlcrops" container is ready');
        
        // Test 3: List files (should work even if empty)
        const files = await azureControlPriceBlobService.listFiles();
        console.log(`✅ Container accessible - found ${files.length} existing files`);
        
        console.log('\n🎉 All validations passed!');
        console.log('📝 The ControlPrice Azure integration is ready to use.');
        console.log('\n📖 Next steps:');
        console.log('   1. Start your server: npm start');
        console.log('   2. Test the API endpoints using Postman');
        console.log('   3. Check CONTROLPRICE_AZURE_INTEGRATION.md for detailed usage');
        
    } catch (error) {
        console.error('\n❌ Validation failed:', error.message);
        console.log('\n🔍 Troubleshooting:');
        console.log('   1. Verify AZURE_STORAGE_CONNECTION_STRING in .env file');
        console.log('   2. Ensure Azure Storage Account is accessible');
        console.log('   3. Check network connectivity');
        process.exit(1);
    }
}

// Run validation
validateAzureSetup();