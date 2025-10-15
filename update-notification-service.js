/**
 * Update Notification Service for Multiple Recipient Roles
 * This script creates an updated version of the notification service with array support
 */

import fs from 'fs';

// Read the current notification service file
const filePath = './services/notificationService.js';
const content = fs.readFileSync(filePath, 'utf8');

// Replace all instances of recipientRole: 'role' with recipientRole: ['role']
const updatedContent = content
  // Replace single role assignments with array format
  .replace(/recipientRole: '([^']+)'/g, "recipientRole: ['$1']")
  
  // Replace role variables with array format
  .replace(/recipientRole: userData\.role/g, "recipientRole: formatRecipientRoles(userData.role)")
  .replace(/recipientRole: ([a-zA-Z]+\.role)/g, "recipientRole: formatRecipientRoles($1)")
  
  // Special cases for dynamic roles
  .replace(/recipientRole: role/g, "recipientRole: formatRecipientRoles(role)")
  .replace(/recipientRole: userRole/g, "recipientRole: formatRecipientRoles(userRole)")
  .replace(/recipientRole: driverRole/g, "recipientRole: formatRecipientRoles(driverRole)");

// Write the updated content
fs.writeFileSync(filePath + '.updated', updatedContent);

console.log('✅ Updated notification service created as notificationService.js.updated');
console.log('📝 Review the changes and replace the original file if satisfied');

// Show a preview of changes
const lines = content.split('\n');
const updatedLines = updatedContent.split('\n');

console.log('\n📋 Preview of changes:');
let changeCount = 0;

for (let i = 0; i < lines.length && changeCount < 10; i++) {
  if (lines[i] !== updatedLines[i] && lines[i].includes('recipientRole:')) {
    console.log(`\nLine ${i + 1}:`);
    console.log(`  Before: ${lines[i].trim()}`);
    console.log(`  After:  ${updatedLines[i].trim()}`);
    changeCount++;
  }
}

if (changeCount >= 10) {
  console.log('\n... and more changes');
}

console.log(`\n📊 Total lines processed: ${lines.length}`);
console.log(`📝 Changes detected: ${changeCount}`);