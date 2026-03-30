import { Platform } from 'react-native';

// Store discovered devices
let discoveredDevices: Map<string, any> = new Map();
let scanningActive = false;
let mockInterval: any = null;

// Mock device names for demo
const mockDeviceNames = [
  'Samsung Galaxy',
  'iPhone 15',
  'Pixel 8',
  'OnePlus 12',
  'Xiaomi Mi',
  'Rescuer Phone',
  'Survivor Device',
  'Emergency Kit',
  'Team Alpha',
  'Team Bravo'
];

// Check if Bluetooth is available (mock - always true for demo)
export const isBluetoothAvailable = async () => {
  return true;
};

// Start discovering nearby devices (with mock data)
export const startDiscovery = async (onDeviceFound: (device: any) => void) => {
  if (scanningActive) {
    console.log('Already scanning');
    return;
  }

  scanningActive = true;
  
  // Mock: Simulate finding new devices every 3 seconds
  mockInterval = setInterval(() => {
    if (!scanningActive) return;
    
    // Generate random device
    const randomId = Math.random().toString(36).substring(7);
    const randomName = mockDeviceNames[Math.floor(Math.random() * mockDeviceNames.length)];
    const randomSignal = Math.floor(Math.random() * 100);
    
    if (!discoveredDevices.has(randomId)) {
      discoveredDevices.set(randomId, {
        id: randomId,
        name: `${randomName} ${randomId.slice(0, 4)}`,
        signalStrength: randomSignal,
      });
      
      onDeviceFound({
        id: randomId,
        name: `${randomName} ${randomId.slice(0, 4)}`,
        signalStrength: randomSignal,
      });
    }
  }, 5000); // New device every 5 seconds
};

// Stop discovering
export const stopDiscovery = async () => {
  scanningActive = false;
  if (mockInterval) {
    clearInterval(mockInterval);
    mockInterval = null;
  }
};

// Connect to a specific device
export const connectToDevice = async (deviceId: string) => {
  console.log(`Connecting to device: ${deviceId}`);
  return { id: deviceId, connected: true };
};

// Send message to connected devices
export const sendMessage = async (deviceId: string, message: string) => {
  console.log(`[MESH] Sending to ${deviceId}: ${message}`);
  // Mock: simulate successful send
  return true;
};

// Get all discovered devices
export const getDiscoveredDevices = () => {
  return Array.from(discoveredDevices.values());
};

// Clear discovered devices
export const clearDiscoveredDevices = () => {
  discoveredDevices.clear();
};

// Add a mock device manually (for testing)
export const addMockDevice = (name: string) => {
  const id = Math.random().toString(36).substring(7);
  const device = {
    id: id,
    name: name,
    signalStrength: Math.floor(Math.random() * 100),
  };
  discoveredDevices.set(id, device);
  return device;
};