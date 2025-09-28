import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, StatusBar, Alert } from 'react-native';
import { TextInput, Button, useTheme } from 'react-native-paper';
import { authService } from '../services/firebase';

const SignUpScreen = ({ navigation }) => {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // --- THIS FUNCTION IS UPDATED ---
  const handleSignUp = () => {
    if (!name || !email || !password) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }
    setLoading(true);
    authService
      .createUserWithEmailAndPassword(email.trim(), password)
      .then(userCredentials => {
        return userCredentials.user.updateProfile({
          displayName: name,
        });
      })
      .then(() => {
        setLoading(false);
        // On success, show an alert and navigate to Home on OK
        Alert.alert('Success!', 'Your account has been created.', [
            { text: 'OK', onPress: () => navigation.replace('Home') },
        ]);
      })
      .catch(error => {
        setLoading(false);
        // On failure, show an alert and stay on the page
        Alert.alert('Sign Up Error', error.message);
      });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.headerText}>Create Account</Text>
      </View>
      <View style={styles.formContainer}>
        <TextInput
          label="Full Name"
          value={name}
          onChangeText={setName}
          style={styles.input}
          left={<TextInput.Icon icon="account" />}
        />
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
          onPress={handleSignUp} 
          style={styles.button}
          labelStyle={styles.buttonLabel}
          loading={loading}
          disabled={loading}
        >
          Sign Up
        </Button>
        <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
          <Text style={styles.linkText}>Already have an account? Sign In</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ... Your styles remain the same
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#6200ee' },
    header: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 20, paddingBottom: 50 },
    headerText: { color: 'white', fontWeight: 'bold', fontSize: 30 },
    formContainer: { flex: 3, backgroundColor: 'white', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingVertical: 30 },
    input: { marginBottom: 15 },
    button: { marginTop: 20, paddingVertical: 10, borderRadius: 10 },
    buttonLabel: { fontSize: 16 },
    linkText: { color: '#6200ee', marginTop: 15, textAlign: 'center', fontWeight: 'bold' }
});

export default SignUpScreen;