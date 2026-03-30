import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { getMessages, saveMessage } from '../services/MessageService';
import { sendMessage, getDiscoveredDevices } from '../services/MeshService';

interface Message {
  id: string;
  text: string;
  sender: string;
  timestamp: number;
  isEmergency: boolean;
  isRead: boolean;
}

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Load messages on screen load
  useEffect(() => {
    loadMessages();
    
    // Refresh messages every 3 seconds
    const interval = setInterval(loadMessages, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadMessages = async () => {
    const loadedMessages = await getMessages();
    setMessages(loadedMessages);
  };

  const sendChatMessage = async () => {
    if (!inputText.trim()) return;
    
    setIsSending(true);
    
    // Detect if message contains emergency keywords
    const emergencyKeywords = ['help', 'emergency', 'trapped', 'injured', 'danger', 'sos', 'urgent', 'rescue', 'save', 'bleeding', 'unconscious'];
    const isEmergency = emergencyKeywords.some(keyword => 
      inputText.toLowerCase().includes(keyword)
    );
    
    // Save message locally
    const newMessage = await saveMessage({
      text: inputText,
      sender: 'Me',
      timestamp: Date.now(),
      isEmergency: isEmergency,
      isRead: true,
    });
    
    if (newMessage) {
      setMessages(prev => [newMessage, ...prev]);
      setInputText('');
      
      // Broadcast to nearby devices
      const nearbyDevices = getDiscoveredDevices();
      let broadcastCount = 0;
      
      for (const device of nearbyDevices) {
        const success = await sendMessage(device.id, inputText);
        if (success) broadcastCount++;
      }
      
      if (broadcastCount > 0) {
        console.log(`Broadcast to ${broadcastCount} devices`);
      }
      
      if (isEmergency) {
        Alert.alert(
          '⚠️ EMERGENCY ALERT',
          'Your message has been marked as emergency and broadcast to nearby devices',
          [{ text: 'OK' }]
        );
      }
    }
    
    setIsSending(false);
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={[
      styles.messageBubble,
      item.isEmergency ? styles.emergencyBubble : styles.normalBubble,
      item.sender === 'Me' ? styles.myMessage : styles.theirMessage
    ]}>
      <Text style={[
        styles.messageText,
        item.isEmergency && styles.emergencyText
      ]}>
        {item.isEmergency && '🔴 '}
        {item.text}
      </Text>
      <Text style={styles.timestamp}>
        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </Text>
    </View>
  );

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        inverted
        style={styles.messageList}
        contentContainerStyle={styles.messageListContent}
      />
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type a message..."
          placeholderTextColor="#999"
          multiline
          editable={!isSending}
        />
        <TouchableOpacity
          style={[styles.sendButton, isSending && styles.disabledButton]}
          onPress={sendChatMessage}
          disabled={isSending}>
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 18,
    marginBottom: 8,
  },
  normalBubble: {
    backgroundColor: 'white',
  },
  emergencyBubble: {
    backgroundColor: '#FFE5E5',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
  },
  theirMessage: {
    alignSelf: 'flex-start',
  },
  messageText: {
    fontSize: 15,
    color: '#000',
  },
  emergencyText: {
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  timestamp: {
    fontSize: 10,
    color: '#666',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
    maxHeight: 80,
    fontSize: 15,
  },
  sendButton: {
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  sendButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 15,
  },
});