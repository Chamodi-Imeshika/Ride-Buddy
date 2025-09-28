import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { View, StyleSheet, PermissionsAndroid, Platform, ActivityIndicator, TouchableOpacity, Text, Modal, Linking, TextInput, Keyboard, FlatList, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MapView, { Marker, Polyline, PROVIDER_OSMDROID, UrlTile } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';
import polyline from '@mapbox/polyline';
import ProfilePicture from '../components/ProfilePicture';
import { authService, databaseService } from '../services/firebase';
// MODIFIED: Added 'get' to the import list
import { ref, onValue, set, remove, get } from '@react-native-firebase/database'; 
import { Button } from 'react-native-paper';

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { ...StyleSheet.absoluteFillObject },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  errorText: { fontSize: 16, textAlign: 'center', color: '#333', marginBottom: 20 },
  searchContainer: {
    position: 'absolute',
    top: 50,
    width: '75%',
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 25,
    elevation: 5,
    zIndex: 10,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
  },
  searchIcon: {
      fontSize: 18,
      color: '#555'
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 15,
    marginLeft: 8,
  },
  suggestionsList: {
    maxHeight: 200,
    borderTopWidth: 1,
    borderColor: '#eee',
  },
  suggestionItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderColor: '#eee',
  },
  buttonContainer: {
    position: 'absolute',
    right: 15,
    top: '50%',
    transform: [{ translateY: -110 }],
  },
  button: { backgroundColor: 'rgba(255, 255, 255, 0.9)', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginVertical: 5, elevation: 5 },
  buttonText: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  findBuddyContainer: {
    position: 'absolute',
    bottom: 85,
    width: '100%',
    alignItems: 'center',
  },
  infoText: {
    backgroundColor: 'white',
    color: 'black',
    fontWeight: 'bold',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    elevation: 5,
  },
  findBuddyButton: {
      backgroundColor: '#2196F3',
      paddingHorizontal: 30,
      paddingVertical: 15,
      borderRadius: 30,
      elevation: 5,
  },
  findBuddyButtonText: {
      color: 'white',
      fontWeight: 'bold',
      fontSize: 18,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeInfoContainer: {
    backgroundColor: 'white',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    elevation: 5,
  },
  routeInfoText: {
    color: 'black',
    fontWeight: 'bold',
  },
  googleMapsButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    elevation: 5,
  },
  googleMapsButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  modalContainer: { flex: 1, justifyContent: 'flex-end' },
  modalView: { width: '100%', backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 35, alignItems: 'center', elevation: 5 },
  modalText: { marginBottom: 15, textAlign: 'center', fontSize: 18 },
  modalButtonContainer: { flexDirection: 'row', justifyContent: 'space-around', width: '100%' },
  modalButton: { borderRadius: 20, padding: 10, elevation: 2, flex: 1, marginHorizontal: 10 },
  modalButtonText: { fontWeight: 'bold', textAlign: 'center' },
  markerContainer: { alignItems: 'center' },
  labelContainer: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  labelText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  pin: { width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
});

const CustomMarker = ({ coordinate, title, pinColor }) => (
  <Marker coordinate={coordinate} anchor={{ x: 0.5, y: 1 }}>
    <View style={styles.markerContainer}>
      <View style={[styles.labelContainer, { backgroundColor: pinColor }]}>
        <Text style={styles.labelText}>{title}</Text>
      </View>
      <View style={[styles.pin, { borderTopColor: pinColor }]} />
    </View>
  </Marker>
);

const HomeScreen = () => {
  const navigation = useNavigation();
  const user = authService.currentUser;

  // State Management
  const [currentPosition, setCurrentPosition] = useState(null);
  const [destination, setDestination] = useState(null);
  const [isModalVisible, setModalVisible] = useState(false);
  const [tempDestination, setTempDestination] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeDetails, setRouteDetails] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchedLocation, setSearchedLocation] = useState(null);
  const [otherUsers, setOtherUsers] = useState({});
  const [locationError, setLocationError] = useState(null);
  const [routePolyline, setRoutePolyline] = useState(null);
  const [poolDetails, setPoolDetails] = useState(null);

  // Refs
  const mapRef = useRef(null);
  const searchTimeout = useRef(null);
  const locationWatchId = useRef(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity 
          onPress={() => navigation.navigate('Profile')}
          style={{ marginRight: 15 }}
        >
          <ProfilePicture size={32} photoURL={user?.photoURL} displayName={user?.displayName} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, user]);

  useEffect(() => {
    requestLocationPermission();
  }, []);

  useEffect(() => {
    if (!user) return;
    const locationsRef = ref(databaseService, 'live_locations');
    const unsubscribe = onValue(locationsRef, (snapshot) => {
      const data = snapshot.val() || {};
      if (data[user.uid]) delete data[user.uid];
      setOtherUsers(data);
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const requestRef = ref(databaseService, `/ride_requests/${user.uid}`);
    const unsubscribe = onValue(requestRef, async (snapshot) => {
        const myRequest = snapshot.val();
        if (myRequest && myRequest.status === 'in_pool' && myRequest.poolId) {
            // MODIFIED: Use the new get() function instead of .once('value')
            const poolSnapshot = await get(ref(databaseService, `/pools/${myRequest.poolId}`));
            setPoolDetails(poolSnapshot.val());
        } else {
            setPoolDetails(null);
        }
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    return () => stopLocationUpdates();
  }, []);

  const requestLocationPermission = async () => {
    setLocationError(null);
    setCurrentPosition(null);
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Access Permission',
            message: 'We need access to your location to show you on the map.',
            buttonPositive: 'OK',
          },
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          fetchLocation();
        } else {
          setLocationError('Location permission denied. Please enable it in your app settings to continue.');
        }
      } catch (err) {
        console.warn(err);
        setLocationError('An error occurred while requesting permission.');
      }
    } else {
      fetchLocation();
    }
  };

  const fetchLocation = () => {
    Geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCurrentPosition({
          latitude,
          longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        });
        setLocationError(null);
      },
      (error) => {
        console.log(error);
        setLocationError('Could not fetch location. Please ensure your GPS is turned on and try again.');
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 }
    );
  };

  const startLocationUpdates = (destinationCoords) => {
    if (locationWatchId.current) return;
    locationWatchId.current = Geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const userLocation = {
          latitude,
          longitude,
          displayName: user?.displayName || 'Buddy',
          destination: destinationCoords,
        };
        if(user) {
          const userLocationRef = ref(databaseService, `live_locations/${user.uid}`);
          set(userLocationRef, userLocation);
        }
      },
      (error) => console.log('WatchPosition Error:', error),
      { enableHighAccuracy: true, distanceFilter: 10, interval: 5000 }
    );
  };
  
  const stopLocationUpdates = () => {
    if (locationWatchId.current) {
      Geolocation.clearWatch(locationWatchId.current);
      locationWatchId.current = null;
    }
    if (user) {
      const userLocationRef = ref(databaseService, `live_locations/${user.uid}`);
      remove(userLocationRef);
    }
  };

  const handleSearchTextChange = (text) => {
    setSearchQuery(text);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (text.length > 2) {
      searchTimeout.current = setTimeout(async () => {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(text)}&format=json&limit=5`;
        try {
          const response = await fetch(url, { headers: { 'User-Agent': 'SimpleApp / 1.0' } });
          const json = await response.json();
          setSuggestions(json || []);
        } catch (error) { console.error('Failed to fetch suggestions:', error); }
      }, 500);
    } else {
      setSuggestions([]);
    }
  };

  const onSuggestionPress = (item) => {
    const { lat, lon, display_name } = item;
    const location = { latitude: parseFloat(lat), longitude: parseFloat(lon) };
    setSearchQuery(display_name);
    setSearchedLocation(location);
    setSuggestions([]);
    Keyboard.dismiss();
    mapRef.current.animateToRegion({ ...location, latitudeDelta: 0.02, longitudeDelta: 0.01 }, 1000);
  };

  const handleSetDestination = (event) => {
    const coords = event.nativeEvent.coordinate;
    setTempDestination(coords);
    setSearchedLocation(null);
    setModalVisible(true);
  };
  
  const confirmDestination = async () => {
    if (!currentPosition || !tempDestination) return;
    setDestination(tempDestination);
    setModalVisible(false);
    startLocationUpdates(tempDestination);
    
    try {
      const response = await fetch(`http://router.project-osrm.org/route/v1/driving/${currentPosition.longitude},${currentPosition.latitude};${tempDestination.longitude},${tempDestination.latitude}?overview=full&geometries=polyline`);
      const json = await response.json();
      if (json.routes && json.routes.length > 0) {
        const route = json.routes[0];
        const geometry = route.geometry;
        setRoutePolyline(geometry);
        setRouteDetails({ distance: (route.distance / 1000).toFixed(2) });
        const decodedCoords = polyline.decode(geometry).map(point => ({ latitude: point[0], longitude: point[1] }));
        setRouteCoordinates(decodedCoords);
        mapRef.current.fitToCoordinates(decodedCoords, { edgePadding: { top: 100, right: 100, bottom: 100, left: 100 }, animated: true });
      }
    } catch (error) {
      console.error("Error fetching route: ", error);
      setRouteCoordinates([currentPosition, tempDestination]);
      setRouteDetails(null);
    }
  };
  
  const handleClearDestination = () => {
    stopLocationUpdates();
    if (user) {
      const rideRequestRef = ref(databaseService, `/ride_requests/${user.uid}`);
      remove(rideRequestRef);
    }
    setDestination(null);
    setRouteCoordinates([]);
    setRouteDetails(null);
    setRoutePolyline(null);
    setPoolDetails(null);
    setSearchedLocation(null);
    setSearchQuery('');
    recenterMap();
  };

  const handleFindBuddyPress = () => {
    if (!currentPosition || !destination || !routePolyline) {
        Alert.alert("Set Route First", "Please set a destination before finding a buddy.");
        return;
    }
    navigation.navigate('FindBuddy', {
        startPoint: { latitude: currentPosition.latitude, longitude: currentPosition.longitude },
        endPoint: { latitude: destination.latitude, longitude: destination.longitude },
        routePolyline,
    });
  };
  
  const openInGoogleMaps = () => {
    if (!currentPosition || !destination) return;
    const url = `https://www.google.com/maps/dir/?api=1&origin=${currentPosition.latitude},${currentPosition.longitude}&destination=${destination.latitude},${destination.longitude}`;
    Linking.openURL(url);
  };

  const handleZoom = (delta) => {
    if (mapRef.current) {
      mapRef.current.getCamera().then(cam => {
        cam.altitude *= delta;
        mapRef.current.animateCamera(cam);
      });
    }
  };

  const recenterMap = () => {
    if (mapRef.current && currentPosition) {
      mapRef.current.animateToRegion(currentPosition, 1000);
    }
  };
  
  const onMapPress = () => {
      setSuggestions([]);
      setSearchQuery('');
      Keyboard.dismiss();
  };

  if (!currentPosition) {
    if (locationError) {
      return (
        <View style={styles.center}>
          <Text style={styles.errorText}>{locationError}</Text>
          <Button mode="contained" onPress={requestLocationPermission}>
            Try Again
          </Button>
        </View>
      );
    }
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 10 }}>Getting your location...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Modal animationType="slide" transparent={true} visible={isModalVisible} onRequestClose={() => setModalVisible(false)}>
         <View style={styles.modalContainer}>
           <View style={styles.modalView}>
             <Text style={styles.modalText}>Set this location as your destination?</Text>
             <View style={styles.modalButtonContainer}>
               <TouchableOpacity style={[styles.modalButton, { backgroundColor: '#cccccc' }]} onPress={() => setModalVisible(false)}>
                 <Text style={styles.modalButtonText}>Cancel</Text>
               </TouchableOpacity>
               <TouchableOpacity style={[styles.modalButton, { backgroundColor: '#2196F3' }]} onPress={confirmDestination}>
                 <Text style={[styles.modalButtonText, { color: 'white' }]}>Confirm</Text>
               </TouchableOpacity>
             </View>
            </View>
          </View>
      </Modal>

      <MapView
        ref={mapRef}
        provider={PROVIDER_OSMDROID}
        style={styles.map}
        initialRegion={currentPosition}
        showsUserLocation={true}
        showsMyLocationButton={false}
        onLongPress={handleSetDestination}
        onPress={onMapPress}
      >
        <UrlTile
          urlTemplate="https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png"
          maximumZ={19}
          flipY={false}
        />
        
        {destination && (
          <>
            <CustomMarker coordinate={currentPosition} title="Start" pinColor="#4CAF50" />
            <CustomMarker coordinate={destination} title="End" pinColor="#F44336" />
            <Polyline coordinates={routeCoordinates} strokeColor="#E60000" strokeWidth={5} />
          </>
        )}

        {poolDetails && Object.entries(poolDetails.routes).map(([uid, pLine]) => {
            if (uid === user.uid) return null;
            const coords = polyline.decode(pLine).map(p => ({ latitude: p[0], longitude: p[1] }));
            return <Polyline key={uid} coordinates={coords} strokeColor="#0000FF" strokeWidth={4} />;
        })}

        {searchedLocation && !destination && (
          <Marker coordinate={searchedLocation} title={searchQuery} pinColor="blue" />
        )}
        
        {Object.values(otherUsers).map((otherUser, index) => (
          <CustomMarker
            key={index}
            coordinate={{
              latitude: otherUser.latitude,
              longitude: otherUser.longitude,
            }}
            title={otherUser.displayName}
            pinColor="#9C27B0"
          />
        ))}
      </MapView>
      
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search..."
              value={searchQuery}
              onChangeText={handleSearchTextChange}
            />
        </View>
        {suggestions.length > 0 && (
          <FlatList
            data={suggestions}
            keyExtractor={(item) => item.place_id.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.suggestionItem} onPress={() => onSuggestionPress(item)}>
                <Text numberOfLines={1}>{item.display_name}</Text>
              </TouchableOpacity>
            )}
            style={styles.suggestionsList}
          />
        )}
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={() => handleZoom(0.5)}><Text style={styles.buttonText}>+</Text></TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={() => handleZoom(2)}><Text style={styles.buttonText}>-</Text></TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={recenterMap}><Text style={styles.buttonText}>◎</Text></TouchableOpacity>
        {destination && (<TouchableOpacity style={styles.button} onPress={handleClearDestination}><Text style={styles.buttonText}>X</Text></TouchableOpacity>)}
      </View>
      
      <View style={styles.bottomContainer}>
        {destination && routeDetails && (
          <>
            <View style={styles.routeInfoContainer}>
              <Text style={styles.routeInfoText}>Distance: {routeDetails.distance} km</Text>
            </View>
            <TouchableOpacity style={styles.googleMapsButton} onPress={openInGoogleMaps}>
              <Text style={styles.googleMapsButtonText}>Open in Google Maps</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <View style={styles.findBuddyContainer}>
        {!destination && (
          <Text style={styles.infoText}>Long-press on map to set a destination</Text>
        )}
        {destination && !poolDetails && (
          <TouchableOpacity style={styles.findBuddyButton} onPress={handleFindBuddyPress}>
            <Text style={styles.findBuddyButtonText}>Find Buddy</Text>
          </TouchableOpacity>
        )}
        {poolDetails && (
            <View style={styles.routeInfoContainer}>
              <Text style={styles.routeInfoText}>You are in a pool! 🤝</Text>
            </View>
        )}
      </View>
    </View>
  );
};

export default HomeScreen;