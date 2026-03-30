import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { getDiscoveredDevices, startDiscovery, stopDiscovery } from '../services/MeshService';

interface Device {
  id: string;
  name: string;
  signalStrength: number;
}

export default function MeshNetworkScreen() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [isScanning, setIsScanning] = useState(true);
  const [networkSize, setNetworkSize] = useState(1);

  useEffect(() => {
    loadDevices();
    
    // Refresh devices every 5 seconds
    const interval = setInterval(loadDevices, 5000);
    return () => {
      clearInterval(interval);
      stopDiscovery();
    };
  }, []);

  const loadDevices = async () => {
    const discoveredDevices = await getDiscoveredDevices();
    setDevices(discoveredDevices);
    setNetworkSize(discoveredDevices.length + 1);
  };

  const toggleScanning = async () => {
    if (isScanning) {
      await stopDiscovery();
      setIsScanning(false);
      Alert.alert('Scanning Stopped', 'Device discovery has been paused');
    } else {
      setIsScanning(true);
      await startDiscovery((device) => {
        console.log('Device found:', device);
        loadDevices();
      });
      Alert.alert('Scanning Started', 'Looking for nearby devices');
    }
  };

  const renderDevice = ({ item }: { item: Device }) => (
    <View style={styles.deviceCard}>
      <View style={styles.deviceInfo}>
        <Text style={styles.deviceIcon}>📱</Text>
        <View>
          <Text style={styles.deviceName}>{item.name || 'Unknown Device'}</Text>
          <Text style={styles.deviceId}>ID: {item.id.slice(0, 8)}...</Text>
        </View>
      </View>
      <View style={styles.signalContainer}>
        <Text style={styles.signalText}>Signal: {item.signalStrength}%</Text>
        <View style={styles.signalBar}>
          <View style={[styles.signalLevel, { width: `${item.signalStrength}%` }]} />
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Network Stats */}
      <View style={styles.statsCard}>
        <Text style={styles.statsTitle}>🌐 Mesh Network</Text>
        <Text style={styles.statsNumber}>{networkSize}</Text>
        <Text style={styles.statsLabel}>Connected Devices</Text>
        <Text style={styles.statsNote}>
          Includes you + {devices.length} nearby device(s)
        </Text>
      </View>
      
      {/* Controls */}
      <View style={styles.controlsCard}>
        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>🔍 Auto-Scan</Text>
          <Switch
            value={isScanning}
            onValueChange={toggleScanning}
            trackColor={{ false: '#767577', true: '#007AFF' }}
            thumbColor={isScanning ? '#fff' : '#f4f3f4'}
          />
        </View>
        <Text style={styles.scanStatus}>
          {isScanning ? 'Scanning for devices...' : 'Scanning paused'}
        </Text>
      </View>
      
      {/* Device List */}
      <View style={styles.devicesCard}>
        <Text style={styles.devicesTitle}>Nearby Devices ({devices.length})</Text>
        {devices.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📡</Text>
            <Text style={styles.emptyText}>No devices found nearby</Text>
            <Text style={styles.emptySubtext}>
              Make sure Bluetooth is ON and others have the app open
            </Text>
          </View>
        ) : (
          <FlatList
            data={devices}
            renderItem={renderDevice}
            keyExtractor={item => item.id}
            scrollEnabled={false}
          />
        )}
      </View>
      
      {/* Info Note */}
      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          💡 Messages automatically hop between devices to reach the whole network
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 15,
  },
  statsCard: {
    backgroundColor: '#007AFF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
    elevation: 3,
  },
  statsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  statsNumber: {
    fontSize: 64,
    fontWeight: 'bold',
    color: 'white',
  },
  statsLabel: {
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
  },
  statsNote: {
    fontSize: 12,
    color: 'white',
    opacity: 0.7,
    marginTop: 5,
  },
  controlsCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  scanStatus: {
    fontSize: 12,
    color: '#666',
    marginTop: 10,
  },
  devicesCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    flex: 1,
    elevation: 3,
  },
  devicesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  deviceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deviceIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  deviceName: {
    fontSize: 14,
    fontWeight: '500',
  },
  deviceId: {
    fontSize: 10,
    color: '#999',
    marginTop: 2,
  },
  signalContainer: {
    alignItems: 'flex-end',
  },
  signalText: {
    fontSize: 12,
    color: '#4CD964',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  signalBar: {
    width: 60,
    height: 4,
    backgroundColor: '#eee',
    borderRadius: 2,
    overflow: 'hidden',
  },
  signalLevel: {
    height: '100%',
    backgroundColor: '#4CD964',
    borderRadius: 2,
  },
  emptyState: {
    alignItems: 'center',
    padding: 30,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#E8F0FE',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  infoText: {
    fontSize: 12,
    color: '#007AFF',
    textAlign: 'center',
  },
});