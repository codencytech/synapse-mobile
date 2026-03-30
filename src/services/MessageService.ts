import AsyncStorage from '@react-native-async-storage/async-storage';

interface Message {
  id: string;
  text: string;
  sender: string;
  timestamp: number;
  isEmergency: boolean;
  isRead: boolean;
}

const MESSAGES_STORAGE_KEY = 'synapse_messages';
const EMERGENCY_STORAGE_KEY = 'synapse_emergencies';

// Save a new message locally
export const saveMessage = async (message: Omit<Message, 'id'>) => {
  try {
    const existingMessages = await getMessages();
    const newMessage: Message = {
      ...message,
      id: Date.now().toString(),
      timestamp: Date.now(),
    };
    
    const updatedMessages = [newMessage, ...existingMessages];
    await AsyncStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(updatedMessages));
    
    // If emergency, also save to emergency storage
    if (message.isEmergency) {
      await saveEmergencyMessage(newMessage);
    }
    
    return newMessage;
  } catch (error) {
    console.error('Save message error:', error);
    return null;
  }
};

// Get all messages
export const getMessages = async (): Promise<Message[]> => {
  try {
    const messagesJson = await AsyncStorage.getItem(MESSAGES_STORAGE_KEY);
    if (messagesJson) {
      return JSON.parse(messagesJson);
    }
    return [];
  } catch (error) {
    console.error('Get messages error:', error);
    return [];
  }
};

// Save emergency message separately
export const saveEmergencyMessage = async (message: Message) => {
  try {
    const existingEmergencies = await getEmergencyMessages();
    const updated = [message, ...existingEmergencies];
    await AsyncStorage.setItem(EMERGENCY_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Save emergency error:', error);
  }
};

// Get emergency messages only
export const getEmergencyMessages = async (): Promise<Message[]> => {
  try {
    const emergenciesJson = await AsyncStorage.getItem(EMERGENCY_STORAGE_KEY);
    if (emergenciesJson) {
      return JSON.parse(emergenciesJson);
    }
    return [];
  } catch (error) {
    console.error('Get emergencies error:', error);
    return [];
  }
};

// Mark message as read
export const markMessageAsRead = async (messageId: string) => {
  try {
    const messages = await getMessages();
    const updated = messages.map(msg => 
      msg.id === messageId ? { ...msg, isRead: true } : msg
    );
    await AsyncStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Mark read error:', error);
  }
};

// Clear all messages (for testing)
export const clearAllMessages = async () => {
  await AsyncStorage.removeItem(MESSAGES_STORAGE_KEY);
  await AsyncStorage.removeItem(EMERGENCY_STORAGE_KEY);
};