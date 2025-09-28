import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider as PaperProvider } from 'react-native-paper';
import { authService } from './services/firebase';
import { onAuthStateChanged } from '@react-native-firebase/auth'; // <-- Import the new function

// Import all screens
import WelcomeScreen from './screens/WelcomeScreen';
import SignInScreen from './screens/SignInScreen';
import SignUpScreen from './screens/SignUpScreen';
import HomeScreen from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import FindBuddyScreen from './screens/FindBuddyScreen';
import MatchesScreen from './screens/MatchesScreen';

const Stack = createStackNavigator();

const App = () => {
  // This logic is needed to switch between Auth and Main app stacks
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // MODIFIED: Use the new onAuthStateChanged function
    const subscriber = onAuthStateChanged(authService, (user) => {
      setUser(user);
      if (initializing) {
        setInitializing(false);
      }
    });
    return subscriber; // unsubscribe on unmount
  }, [initializing]);

  if (initializing) return null; // Or a loading screen

  return (
    <PaperProvider>
      <NavigationContainer>
        <Stack.Navigator>
          {user ? (
            // Screens for logged-in users
            <>
              <Stack.Screen 
                name="Home" 
                component={HomeScreen}
                options={{ headerShown: true, title: 'Ride Buddy' }}
              />
              <Stack.Screen 
                name="Profile" 
                component={ProfileScreen}
                options={{ title: 'My Profile' }}
              />
              <Stack.Screen 
                name="FindBuddy" 
                component={FindBuddyScreen}
                options={{ title: 'Find a Buddy' }}
              />
              <Stack.Screen 
                name="Matches" 
                component={MatchesScreen}
                options={{ title: 'Available Buddies' }}
              />
            </>
          ) : (
            // Screens for logged-out users
            <>
              <Stack.Screen 
                name="Welcome" 
                component={WelcomeScreen} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="SignIn" 
                component={SignInScreen} 
                options={{ headerShown: false }}
              />
              <Stack.Screen 
                name="SignUp" 
                component={SignUpScreen} 
                options={{ headerShown: false }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
};

export default App;