import React, { useState } from 'react';
import { View, StyleSheet, Text, Alert, TouchableOpacity } from 'react-native';
import { Title, Caption, Button, useTheme } from 'react-native-paper';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import storage from '@react-native-firebase/storage';
import { authService } from '../services/firebase';
import ProfilePicture from '../components/ProfilePicture';

const ProfileScreen = () => {
  const theme = useTheme();
  // Use state for the user to force re-renders when the profile picture changes
  const [user, setUser] = useState(authService.currentUser);
  const [loading, setLoading] = useState(false);

  // --- THIS FUNCTION IS NOW COMPLETE ---
  const handleSignOut = () => {
    authService
      .signOut()
      .then(() => {
        // The listener in App.js will handle navigation automatically.
        console.log('User signed out!');
      })
      .catch(error => {
        Alert.alert('Error signing out', error.message);
      });
  };

  // This function now gives the user a choice
  const handleChoosePhoto = () => {
    Alert.alert(
      "Upload Profile Picture",
      "Choose an option",
      [
        { text: "Choose from Gallery", onPress: () => uploadImage('gallery') },
        { text: "Take Photo", onPress: () => uploadImage('camera') },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };
  
  const uploadImage = (type) => {
    const options = { mediaType: 'photo', quality: 0.7 };
    const callback = async (response) => {
      if (response.didCancel) {
        return;
      }
      if (response.errorCode) {
        Alert.alert('Error', 'Could not open image library.');
        return;
      }
      
      if (response.assets && response.assets.length > 0) {
        setLoading(true);
        const asset = response.assets[0];
        const reference = storage().ref(`profile-pictures/${user.uid}`);
        
        try {
          // Upload file to Firebase Storage
          await reference.putFile(asset.uri);
          
          // Get the download URL
          const url = await reference.getDownloadURL();
          
          // Update user's profile with the new photo URL
          await user.updateProfile({
            photoURL: url,
          });

          // Force a re-render to show the new picture
          setUser({ ...user, photoURL: url });

          Alert.alert('Success!', 'Your profile picture has been updated.');
        } catch (error) {
          console.error(error);
          Alert.alert('Error', 'Failed to upload picture.');
        } finally {
          setLoading(false);
        }
      }
    };

    if (type === 'camera') {
        launchCamera(options, callback);
    } else {
        launchImageLibrary(options, callback);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={handleChoosePhoto}>
        <ProfilePicture size={120} />
      </TouchableOpacity>
      
      <Title style={styles.title}>{user?.displayName || 'Ride Buddy User'}</Title>
      <Caption style={styles.caption}>{user?.email}</Caption>
      
      <Button
        mode="contained"
        onPress={handleChoosePhoto}
        style={styles.button}
        loading={loading}
        disabled={loading}
        icon="camera"
      >
        Change Picture
      </Button>

      <Button
        mode="outlined"
        onPress={handleSignOut}
        style={[styles.button, { marginTop: 15, borderColor: theme.colors.error }]}
        labelStyle={{ color: theme.colors.error }}
        icon="logout"
      >
        Sign Out
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
  },
  caption: {
    fontSize: 14,
    lineHeight: 14,
    color: 'gray',
    marginBottom: 40,
  },
  button: {
    width: '90%',
    paddingVertical: 8,
    borderRadius: 25,
  },
});

export default ProfileScreen;