import { initializeApp, getApps } from '@react-native-firebase/app';
import { getAuth } from '@react-native-firebase/auth';
import { getDatabase } from '@react-native-firebase/database';

// Your Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyDUOU2aETKww4XCOc3F7ABFCnFuZ99ZuTg",
  authDomain: "ride-buddy-2aef0.firebaseapp.com",
  projectId: "ride-buddy-2aef0",
  storageBucket: "ride-buddy-2aef0.firebasestorage.app",
  messagingSenderId: "925677805493",
  appId: "1:925677805493:web:b7dda68273424fad6e83fc"
};

// Check if the default app is already initialized using the new getApps() function
if (getApps().length === 0) {
  initializeApp(firebaseConfig);
}

// Export the modular authentication and database services
export const authService = getAuth();
export const databaseService = getDatabase();