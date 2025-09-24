import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

console.log('🔍 Checking Azure Configuration...\n');

// Check if environment variables are loaded
console.log('Environment Variables:');
console.log('- AZURE_STORAGE_CONNECTION_STRING:', process.env.AZURE_STORAGE_CONNECTION_STRING ? '✅ Set' : '❌ Not set');
console.log('- AZURE_CONTAINER_NAME:', process.env.AZURE_CONTAINER_NAME ? '✅ Set' : '❌ Not set');

if (process.env.AZURE_STORAGE_CONNECTION_STRING) {
    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    
    console.log('\n🔍 Connection String Analysis:');
    
    // Check if it contains the placeholder
    if (connectionString.includes('YOUR_ACTUAL_STORAGE_ACCOUNT_NAME')) {
        console.log('❌ Connection string contains placeholder "YOUR_ACTUAL_STORAGE_ACCOUNT_NAME"');
        console.log('📝 Please replace it with your actual Azure Storage Account name');
        console.log('\n📋 Steps to fix:');
        console.log('1. Go to Azure Portal (portal.azure.com)');
        console.log('2. Navigate to your Storage Account');
        console.log('3. Go to "Access keys" in the left menu');
        console.log('4. Copy the "Connection string" from key1 or key2');
        console.log('5. Replace the entire AZURE_STORAGE_CONNECTION_STRING in .env file');
        process.exit(1);
    }
    
    // Parse connection string components
    const parts = connectionString.split(';');
    const components = {};
    
    parts.forEach(part => {
        const [key, value] = part.split('=');
        if (key && value) {
            components[key] = value;
        }
    });
    
    console.log('- Protocol:', components.DefaultEndpointsProtocol || '❌ Missing');
    console.log('- Account Name:', components.AccountName || '❌ Missing');
    console.log('- Account Key:', components.AccountKey ? '✅ Present' : '❌ Missing');
    console.log('- Endpoint Suffix:', components.EndpointSuffix || '❌ Missing');
    
    // Validate required components
    const requiredComponents = ['DefaultEndpointsProtocol', 'AccountName', 'AccountKey', 'EndpointSuffix'];
    const missingComponents = requiredComponents.filter(comp => !components[comp]);
    
    if (missingComponents.length === 0) {
        console.log('\n✅ Connection string format looks correct!');
        console.log('\n🧪 Ready to test Azure connection with: node test-azure.js');
    } else {
        console.log('\n❌ Connection string is missing components:', missingComponents.join(', '));
    }
} else {
    console.log('\n❌ AZURE_STORAGE_CONNECTION_STRING is not set in .env file');
}

console.log('\n📄 Current .env file should contain:');
console.log('AZURE_STORAGE_CONNECTION_STRING="DefaultEndpointsProtocol=https;AccountName=your-account-name;AccountKey=your-key;EndpointSuffix=core.windows.net"');
console.log('AZURE_CONTAINER_NAME="crops"');