import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { authService } from '../services/firebase';

const ProfilePicture = ({ size = 40 }) => {
  const user = authService.currentUser;
  const photoURL = user?.photoURL;
  const initial = user?.displayName?.charAt(0).toUpperCase() || 'U';

  if (photoURL) {
    // If a photo exists, display it
    return (
      <Image
        source={{ uri: photoURL }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  }

  // Otherwise, display the initial in a colored circle
  return (
    <View style={[styles.initialsContainer, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.initialsText, { fontSize: size * 0.4 }]}>{initial}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  initialsContainer: {
    backgroundColor: '#6200ee',
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default ProfilePicture;