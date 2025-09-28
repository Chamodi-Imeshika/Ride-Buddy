// src/screens/MatchesScreen.js
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, FlatList, Alert, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Button, Card, Avatar, Checkbox } from 'react-native-paper';
import { authService, databaseService } from '../services/firebase';
import polyline from '@mapbox/polyline';
// <-- ADD THIS IMPORT
import { ref, query, orderByChild, equalTo, get, update, remove, push } from '@react-native-firebase/database';

// ... (Helper functions getDistance and calculateRouteOverlap are unchanged)
const getDistance = (coord1, coord2) => { /* ... */ };
const calculateRouteOverlap = (polylineA, polylineB) => { /* ... */ };


const MatchesScreen = () => {
    const route = useRoute();
    const navigation = useNavigation();
    const { myRequest } = route.params;
    const user = authService.currentUser;

    const [loading, setLoading] = useState(true);
    const [matches, setMatches] = useState([]);
    const [selectedBuddies, setSelectedBuddies] = useState({});

    useEffect(() => {
        const findMatches = async () => {
            // MODIFIED: Use the new modular query syntax
            const requestsRef = ref(databaseService, '/ride_requests');
            const requestsQuery = query(requestsRef, orderByChild('status'), equalTo('searching'));
            const snapshot = await get(requestsQuery);
            
            const allRequests = snapshot.val() || {};
            
            const potentialMatches = Object.values(allRequests).filter(req => req.uid !== user.uid);
            
            const confirmedMatches = potentialMatches.filter(otherUser => {
                const modeMatch = myRequest.preferences.mode === otherUser.preferences.mode;
                const startDistance = getDistance(myRequest.route.startPoint, otherUser.route.startPoint);
                const startDistanceMatch = startDistance <= myRequest.preferences.maxDistance;
                const endDistance = getDistance(myRequest.route.endPoint, otherUser.route.endPoint);
                const endDistanceMatch = endDistance <= 1.5;

                if (!modeMatch || !startDistanceMatch) return false;

                const overlapPercentage = calculateRouteOverlap(myRequest.route.routePolyline, otherUser.route.routePolyline);
                const overlapMatch = overlapPercentage >= 60;
                
                return endDistanceMatch || overlapMatch;
            });
            
            setMatches(confirmedMatches);
            setLoading(false);
        };

        findMatches();

        // MODIFIED: Use the modular remove() function in the cleanup
        return () => {
          if (user) {
            const myRequestRef = ref(databaseService, `/ride_requests/${user.uid}`);
            remove(myRequestRef);
          }
        }
    }, []);

    const toggleBuddySelection = (uid) => {
        setSelectedBuddies(prev => ({ ...prev, [uid]: !prev[uid] }));
    };

    const handleCreatePool = async () => {
        const selectedIds = Object.keys(selectedBuddies).filter(uid => selectedBuddies[uid]);
        if (selectedIds.length === 0) {
            Alert.alert('No Buddies Selected', 'Please select at least one buddy to create a pool.');
            return;
        }

        // MODIFIED: Use push() to get a key, then construct updates for the new modular update()
        const poolsRef = ref(databaseService, '/pools');
        const newPoolRef = push(poolsRef);
        const poolId = newPoolRef.key;

        const members = [user.uid, ...selectedIds];
        const updates = {};
        
        const allMemberData = [myRequest, ...matches.filter(m => selectedIds.includes(m.uid))];
        const poolRoutes = {};
        allMemberData.forEach(member => {
            poolRoutes[member.uid] = member.route.routePolyline;
        });

        updates[`/pools/${poolId}`] = {
            members: members.reduce((obj, uid) => ({ ...obj, [uid]: true }), {}),
            routes: poolRoutes,
            createdAt: new Date().toISOString(),
        };

        members.forEach(uid => {
            updates[`/ride_requests/${uid}/status`] = 'in_pool';
            updates[`/ride_requests/${uid}/poolId`] = poolId;
        });

        await update(ref(databaseService), updates);
        navigation.navigate('Home');
    };

    if (loading) {
        return <View style={styles.center}><ActivityIndicator size="large" /><Text>Finding matches...</Text></View>;
    }

    return (
        <View style={styles.container}>
            {matches.length > 0 ? (
                <FlatList
                    data={matches}
                    keyExtractor={(item) => item.uid}
                    renderItem={({ item }) => (
                        <Card style={styles.card}>
                            <Card.Title
                                title={item.displayName}
                                subtitle={`Vehicle: ${item.preferences.mode}`}
                                left={(props) => <Avatar.Image {...props} source={{ uri: item.photoURL || 'https://api.adorable.io/avatars/285/abott@adorable.png' }} />}
                                right={(props) => <Checkbox {...props} status={selectedBuddies[item.uid] ? 'checked' : 'unchecked'} onPress={() => toggleBuddySelection(item.uid)} />}
                            />
                        </Card>
                    )}
                />
            ) : (
                <View style={styles.center}>
                    <Text>No buddies found matching your criteria.</Text>
                </View>
            )}
            {matches.length > 0 && (
                <Button mode="contained" onPress={handleCreatePool} style={styles.button}>Create Pool</Button>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 10 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: { marginVertical: 5 },
    button: { padding: 8, margin: 10 },
});

export default MatchesScreen;