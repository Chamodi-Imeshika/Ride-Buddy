import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { PaperProvider, useTheme } from 'react-native-paper';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withRepeat, withSequence } from 'react-native-reanimated';

const WelcomeScreen = ({ navigation }) => {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  // Animation effect for the logo
  useEffect(() => {
    scale.value = withRepeat(
      withSequence(withSpring(1.1, { damping: 2, stiffness: 80 }), withSpring(1)),
      -1, // infinite loop
      true // reverse animation
    );
    rotation.value = withRepeat(
        withSequence(
            withSpring(-5, { damping: 2, stiffness: 80 }),
            withSpring(5, { damping: 2, stiffness: 80 })
        ), -1, true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }, { rotateZ: `${rotation.value}deg` }],
    };
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#6200ee" />
      <View style={styles.header}>
        <Animated.Text style={[styles.logo, animatedStyle]}>🚗</Animated.Text>
        <Text style={styles.title}>Ride Buddy</Text>
        <Text style={styles.subtitle}>Share the journey. Split the cost.</Text>
      </View>
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          onPress={() => navigation.navigate('SignIn')}
        >
          <Text style={styles.buttonText}>Log In</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.signUpButton]}
          onPress={() => navigation.navigate('SignUp')}
        >
          <Text style={[styles.buttonText, { color: theme.colors.primary }]}>Sign Up</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flex: 2,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  logo: {
    fontSize: 100,
  },
  title: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    color: 'gray',
    marginTop: 10,
  },
  footer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  button: {
    width: '100%',
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 25,
    marginBottom: 15,
    elevation: 3,
  },
  signUpButton: {
      backgroundColor: 'white',
      borderWidth: 1,
      borderColor: '#6200ee'
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
});

export default WelcomeScreen;