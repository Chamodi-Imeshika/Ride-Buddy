import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, StatusBar, Alert } from 'react-native';
import { TextInput, Button, useTheme } from 'react-native-paper';
import { authService } from '../services/firebase';
import { signInWithEmailAndPassword } from '@react-native-firebase/auth'; // <-- ADD THIS IMPORT

const SignInScreen = ({ navigation }) => {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password.');
      return;
    }
    setLoading(true);
    
    // MODIFIED: Use the new modular function
    signInWithEmailAndPassword(authService, email.trim(), password)
      .then(() => {
        setLoading(false);
        // On success, the onAuthStateChanged listener in App.js will handle navigation.
        // The navigation.replace('Home') call is no longer needed here if your App.js handles it.
      })
      .catch(error => {
        setLoading(false);
        Alert.alert('Sign In Error', 'Invalid email or password. Please try again.');
        console.error(error);
      });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.headerText}>Welcome Back</Text>
      </View>
      <View style={styles.formContainer}>
        <TextInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          style={styles.input}
          keyboardType="email-address"
          autoCapitalize="none"
          left={<TextInput.Icon icon="email" />}
        />
        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          style={styles.input}
          secureTextEntry
          left={<TextInput.Icon icon="lock" />}
        />
        <Button 
          mode="contained" 
          onPress={handleSignIn} 
          style={styles.button}
          labelStyle={styles.buttonLabel}
          loading={loading}
          disabled={loading}
        >
          Sign In
        </Button>
        <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
          <Text style={styles.linkText}>Don't have an account? Sign Up</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#6200ee',
    },
    header: {
        flex: 1,
        justifyContent: 'flex-end',
        paddingHorizontal: 20,
        paddingBottom: 50,
    },
    headerText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 30,
    },
    formContainer: {
        flex: 3,
        backgroundColor: 'white',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingHorizontal: 20,
        paddingVertical: 30,
    },
    input: {
        marginBottom: 15,
    },
    button: {
        marginTop: 20,
        paddingVertical: 10,
        borderRadius: 10,
    },
    buttonLabel: {
        fontSize: 16,
    },
    linkText: {
        color: '#6200ee',
        marginTop: 15,
        textAlign: 'center',
        fontWeight: 'bold'
    }
});

export default SignInScreen;