import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Vibration,
} from 'react-native';
import { getEmergencyMessages, saveMessage } from '../services/MessageService';
import { sendMessage, getDiscoveredDevices } from '../services/MeshService';

interface EmergencyMessage {
  id: string;
  text: string;
  sender: string;
  timestamp: number;
  isEmergency: boolean;
}

export default function EmergencyScreen() {
  const [emergencies, setEmergencies] = useState<EmergencyMessage[]>([]);
  const [myLocation, setMyLocation] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    loadEmergencies();
    
    // Refresh emergencies every 3 seconds
    const interval = setInterval(loadEmergencies, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadEmergencies = async () => {
    const emergencyList = await getEmergencyMessages();
    const previousCount = emergencies.length;
    setEmergencies(emergencyList);
    
    // Vibrate if new emergency detected
    if (emergencyList.length > previousCount && previousCount > 0) {
      Vibration.vibrate([1000, 500, 1000]);
    }
  };

  const sendEmergencyAlert = async () => {
    if (!myLocation.trim()) {
      Alert.alert('Error', 'Please enter your location');
      return;
    }
    
    setIsSending(true);
    
    const emergencyText = `🚨 EMERGENCY: Need immediate help at ${myLocation}. Please respond urgently! 🚨`;
    
    // Save emergency message
    const newEmergency = await saveMessage({
      text: emergencyText,
      sender: 'Me',
      timestamp: Date.now(),
      isEmergency: true,
      isRead: true,
    });
    
    if (newEmergency) {
      // Broadcast to all nearby devices
      const nearbyDevices = getDiscoveredDevices();
      let broadcastCount = 0;
      
      for (const device of nearbyDevices) {
        const success = await sendMessage(device.id, emergencyText);
        if (success) broadcastCount++;
      }
      
      Alert.alert(
        '⚠️ EMERGENCY ALERT SENT',
        `Your emergency alert has been sent to ${broadcastCount} nearby device(s)`,
        [{ text: 'OK' }]
      );
      
      setMyLocation('');
      await loadEmergencies();
    }
    
    setIsSending(false);
  };

  return (
    <ScrollView style={styles.container}>
      {/* Send Emergency Section */}
      <View style={styles.sendSection}>
        <Text style={styles.sectionTitle}>🚨 Send Emergency Alert</Text>
        <Text style={styles.warningText}>Only use this in real emergencies!</Text>
        <TextInput
          style={styles.locationInput}
          placeholder="Enter your location (street, building, landmark)"
          placeholderTextColor="#999"
          value={myLocation}
          onChangeText={setMyLocation}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendEmergencyButton, isSending && styles.disabledButton]}
          onPress={sendEmergencyAlert}
          disabled={isSending}>
          <Text style={styles.sendEmergencyText}>
            {isSending ? 'SENDING...' : '🚨 SEND EMERGENCY ALERT 🚨'}
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Active Emergencies Section */}
      <View style={styles.emergenciesSection}>
        <Text style={styles.sectionTitle}>
          🔴 Active Emergencies ({emergencies.length})
        </Text>
        {emergencies.length === 0 ? (
          <Text style={styles.noEmergencies}>No active emergencies</Text>
        ) : (
          emergencies.map(emergency => (
            <View key={emergency.id} style={styles.emergencyCard}>
              <Text style={styles.emergencyIcon}>🔴</Text>
              <View style={styles.emergencyContent}>
                <Text style={styles.emergencyText}>{emergency.text}</Text>
                <Text style={styles.emergencyTime}>
                  {new Date(emergency.timestamp).toLocaleString()}
                </Text>
                <Text style={styles.emergencySender}>From: {emergency.sender}</Text>
              </View>
            </View>
          ))
        )}
      </View>
      
      {/* Instructions */}
      <View style={styles.instructionsSection}>
        <Text style={styles.sectionTitle}>⚠️ Emergency Instructions:</Text>
        <Text style={styles.instructionText}>
          1. Enter your exact location above{'\n'}
          2. Tap the red button to broadcast to nearby devices{'\n'}
          3. Your alert will be marked with 🔴 and prioritized{'\n'}
          4. Check Chat screen for responses from rescuers{'\n'}
          5. Update your status on Home screen
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 15,
  },
  sendSection: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  warningText: {
    color: '#FF3B30',
    fontSize: 12,
    marginBottom: 15,
  },
  locationInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    minHeight: 60,
  },
  sendEmergencyButton: {
    backgroundColor: '#FF3B30',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#FF9B94',
  },
  sendEmergencyText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  emergenciesSection: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
  },
  noEmergencies: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
  },
  emergencyCard: {
    flexDirection: 'row',
    backgroundColor: '#FFE5E5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  emergencyIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  emergencyContent: {
    flex: 1,
  },
  emergencyText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },
  emergencyTime: {
    fontSize: 10,
    color: '#666',
    marginBottom: 3,
  },
  emergencySender: {
    fontSize: 11,
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  instructionsSection: {
    backgroundColor: '#FFF9E6',
    borderRadius: 10,
    padding: 15,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#FFCC00',
  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
});