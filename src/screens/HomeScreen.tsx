import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { startDiscovery, stopDiscovery, getDiscoveredDevices, isBluetoothAvailable } from '../services/MeshService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function HomeScreen() {
  const navigation = useNavigation();
  const [nearbyDevices, setNearbyDevices] = useState<any[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [meshSize, setMeshSize] = useState(0);
  const [myStatus, setMyStatus] = useState('safe');
  const [bluetoothReady, setBluetoothReady] = useState(false);

  // Initialize Bluetooth and start scanning
  const initBluetooth = async () => {
    try {
      const available = await isBluetoothAvailable();
      if (!available) {
        Alert.alert(
          'Bluetooth Required',
          'Please enable Bluetooth to use mesh network features',
          [{ text: 'OK' }]
        );
        setBluetoothReady(false);
        return;
      }
      setBluetoothReady(true);
      startScanning();
    } catch (error) {
      console.error('Bluetooth init error:', error);
      setBluetoothReady(false);
    }
  };

  // Start scanning for nearby devices
  const startScanning = async () => {
    setIsScanning(true);
    try {
      await startDiscovery((device: any) => {
        setNearbyDevices(prev => {
          const exists = prev.find(d => d.id === device.id);
          if (!exists) {
            return [...prev, device];
          }
          return prev;
        });
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to scan for devices. Make sure Bluetooth is on.');
      setIsScanning(false);
    }
  };

  // Stop scanning
  const stopScanning = async () => {
    setIsScanning(false);
    await stopDiscovery();
  };

  // Update my status
  const updateStatus = async (status: string) => {
    setMyStatus(status);
    await AsyncStorage.setItem('userStatus', status);
    Alert.alert('Status Updated', `You are now marked as: ${status.toUpperCase()}`);
  };

  // Load devices and status on mount
  useEffect(() => {
    initBluetooth();
    
    // Load saved status
    const loadStatus = async () => {
      const savedStatus = await AsyncStorage.getItem('userStatus');
      if (savedStatus) {
        setMyStatus(savedStatus);
      }
    };
    loadStatus();
    
    // Refresh devices every 5 seconds
    const interval = setInterval(async () => {
      if (bluetoothReady) {
        const devices = getDiscoveredDevices();
        setNearbyDevices(devices);
        setMeshSize(devices.length + 1);
      }
    }, 5000);
    
    return () => {
      clearInterval(interval);
      if (bluetoothReady) {
        stopScanning();
      }
    };
  }, [bluetoothReady]);

  // Get status color
  const getStatusColor = () => {
    switch(myStatus) {
      case 'safe': return '#4CD964';
      case 'rescuer': return '#FF9500';
      case 'injured': return '#FF3B30';
      default: return '#007AFF';
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Bluetooth Status */}
      {!bluetoothReady && (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>⚠️ Bluetooth not available</Text>
          <Text style={styles.warningSubtext}>Enable Bluetooth for mesh network features</Text>
        </View>
      )}

      {/* Mesh Status Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🌐 Mesh Network Status</Text>
        <Text style={styles.meshSize}>{meshSize}</Text>
        <Text style={styles.meshLabel}>devices connected</Text>
        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>Your status: </Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
            <Text style={styles.statusBadgeText}>{myStatus.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionButton, styles.chatButton]}
          onPress={() => navigation.navigate('Chat' as never)}>
          <Text style={styles.buttonText}>💬 Messages</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.networkButton]}
          onPress={() => navigation.navigate('MeshNetwork' as never)}>
          <Text style={styles.buttonText}>📡 Network</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.emergencyButton]}
          onPress={() => navigation.navigate('Emergency' as never)}>
          <Text style={styles.buttonText}>🆘 SOS</Text>
        </TouchableOpacity>
      </View>

      {/* Nearby Devices */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Nearby Devices ({nearbyDevices.length})</Text>
        {nearbyDevices.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📡</Text>
            <Text style={styles.emptyText}>No devices found nearby</Text>
            <Text style={styles.emptySubtext}>
              {bluetoothReady ? 'Make sure others have the app open' : 'Enable Bluetooth to discover devices'}
            </Text>
          </View>
        ) : (
          nearbyDevices.slice(0, 5).map(device => (
            <View key={device.id} style={styles.deviceItem}>
              <View style={styles.deviceInfo}>
                <Text style={styles.deviceIcon}>📱</Text>
                <Text style={styles.deviceName}>{device.name || 'Unknown'}</Text>
              </View>
              <View style={styles.signalContainer}>
                <View style={styles.signalBar}>
                  <View style={[styles.signalLevel, { width: `${device.signalStrength}%` }]} />
                </View>
                <Text style={styles.signalText}>{device.signalStrength}%</Text>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Status Update Buttons */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Update Your Status</Text>
        <View style={styles.statusRow}>
          <TouchableOpacity style={styles.statusSafe} onPress={() => updateStatus('safe')}>
            <Text>✅ Safe</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statusRescuer} onPress={() => updateStatus('rescuer')}>
            <Text>🚑 Rescuer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statusInjured} onPress={() => updateStatus('injured')}>
            <Text>⚠️ Need Help</Text>
          </TouchableOpacity>
        </View>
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
  warningCard: {
    backgroundColor: '#FFE5E5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  warningText: {
    color: '#FF3B30',
    fontWeight: 'bold',
    fontSize: 14,
  },
  warningSubtext: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 4,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  meshSize: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
    textAlign: 'center',
  },
  meshLabel: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  statusText: {
    fontSize: 14,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  statusBadgeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  chatButton: {
    backgroundColor: '#007AFF',
  },
  networkButton: {
    backgroundColor: '#5856D6',
  },
  emergencyButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  deviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deviceIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  deviceName: {
    fontSize: 14,
  },
  signalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signalBar: {
    width: 50,
    height: 4,
    backgroundColor: '#eee',
    borderRadius: 2,
    overflow: 'hidden',
    marginRight: 8,
  },
  signalLevel: {
    height: '100%',
    backgroundColor: '#4CD964',
    borderRadius: 2,
  },
  signalText: {
    fontSize: 12,
    color: '#4CD964',
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 20,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
  },
  emptySubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  statusSafe: {
    backgroundColor: '#4CD964',
    padding: 10,
    borderRadius: 8,
    flex: 0.3,
    alignItems: 'center',
  },
  statusRescuer: {
    backgroundColor: '#FF9500',
    padding: 10,
    borderRadius: 8,
    flex: 0.3,
    alignItems: 'center',
  },
  statusInjured: {
    backgroundColor: '#FF3B30',
    padding: 10,
    borderRadius: 8,
    flex: 0.3,
    alignItems: 'center',
  },
});