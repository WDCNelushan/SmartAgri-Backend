/**
 * Fix notification collection indexes
 * This script will drop problematic indexes and recreate the collection
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function fixNotificationIndexes() {
  try {
    const mongoUrl = process.env.MONGO_DB_URI;
    if (!mongoUrl) {
      throw new Error('MONGO_DB_URI not found in environment variables');
    }
    
    await mongoose.connect(mongoUrl);
    console.log('✅ Database connected successfully');
    
    const db = mongoose.connection.db;
    const collection = db.collection('notifications');
    
    // Get current indexes
    const indexes = await collection.indexes();
    console.log('📋 Current indexes:', indexes.map(idx => idx.name));
    
    // Drop problematic indexes
    try {
      await collection.dropIndex('notification_id_1');
      console.log('🗑️  Dropped notification_id_1 index');
    } catch (e) {
      console.log('ℹ️  notification_id_1 index does not exist');
    }
    
    try {
      await collection.dropIndex('notificationId_1');
      console.log('🗑️  Dropped notificationId_1 index');
    } catch (e) {
      console.log('ℹ️  notificationId_1 index does not exist');
    }
    
    // Optionally drop the entire collection to start fresh
    const shouldDropCollection = true; // Set to false if you want to keep existing data
    
    if (shouldDropCollection) {
      try {
        await collection.drop();
        console.log('🗑️  Dropped notifications collection completely');
      } catch (e) {
        console.log('ℹ️  Collection already empty or does not exist');
      }
    }
    
    console.log('✅ Index cleanup completed');
    
  } catch (error) {
    console.error('❌ Error fixing indexes:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

fixNotificationIndexes();