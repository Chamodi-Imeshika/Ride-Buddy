// src/screens/FindBuddyScreen.js
import React, { useState } from 'react';
import { View, StyleSheet, Text, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Button, Title, Subheading, Card } from 'react-native-paper';
import Slider from '@react-native-community/slider';
import { Picker } from '@react-native-picker/picker';
import { authService, databaseService } from '../services/firebase';
import { ref, set } from '@react-native-firebase/database';

const FindBuddyScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { startPoint, endPoint, routePolyline } = route.params;
  const user = authService.currentUser;

  // MODIFIED: State is now back to KM (default 5 km)
  const [maxDistance, setMaxDistance] = useState(5);
  const [vehicleMode, setVehicleMode] = useState('Car');
  const [loading, setLoading] = useState(false);

  const handleFindMatches = async () => {
    setLoading(true);

    const rideRequest = {
      uid: user.uid,
      displayName: user.displayName || 'Anonymous',
      photoURL: user.photoURL || null,
      status: 'searching',
      // MODIFIED: No conversion needed, value is already in KM
      preferences: { maxDistance, mode: vehicleMode },
      route: {
        startPoint,
        endPoint,
        routePolyline,
      },
      timestamp: new Date().toISOString(),
    };

    try {
      const rideRequestRef = ref(databaseService, `/ride_requests/${user.uid}`);
      await set(rideRequestRef, rideRequest);
      
      navigation.navigate('Matches', { myRequest: rideRequest });

    } catch (error) {
      Alert.alert('Error', 'Could not start search. Please try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Title style={styles.title}>Set Your Preferences</Title>
      
      <Card style={styles.card}>
        <Card.Content>
          <Subheading>Transportation Mode</Subheading>
          <Picker
            selectedValue={vehicleMode}
            onValueChange={(itemValue) => setVehicleMode(itemValue)}
            style={styles.picker}
          >
            <Picker.Item label="Car" value="Car" />
            <Picker.Item label="Motorbike" value="Motorbike" />
            <Picker.Item label="Three-Wheeler" value="Three-Wheeler" />
            <Picker.Item label="Van" value="Van" />
          </Picker>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          {/* MODIFIED: Display is now in KM */}
          <Subheading>Max Buddy Distance: {maxDistance.toFixed(1)} km</Subheading>
          <Text style={styles.caption}>Maximum distance to a buddy's starting point.</Text>
          <Slider
            style={styles.slider}
            // MODIFIED: Slider values are now in KM
            minimumValue={1}
            maximumValue={20}
            step={0.5}
            value={maxDistance}
            onValueChange={setMaxDistance}
            minimumTrackTintColor="#2196F3"
            maximumTrackTintColor="#d3d3d3"
            thumbTintColor="#2196F3"
          />
        </Card.Content>
      </Card>

      <Button
        mode="contained"
        onPress={handleFindMatches}
        loading={loading}
        disabled={loading}
        style={styles.button}
        icon="account-search"
      >
        Find Matches
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  title: {
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 20,
    // MODIFIED: Title color changed to dark purple
    color: '#6A1B9A',
  },
  card: { marginBottom: 20, elevation: 3 },
  picker: { height: 50, width: '100%' },
  slider: { width: '100%', height: 40 },
  caption: { fontSize: 12, color: 'gray', marginBottom: 10 },
  button: { paddingVertical: 8, borderRadius: 25, marginTop: 20 },
});

export default FindBuddyScreen;