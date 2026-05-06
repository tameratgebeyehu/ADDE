import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { supabase } from '@/lib/supabase';
import { colors, radius } from '@adde/ui';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeIn, FadeOut, SlideInUp, SlideOutUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

export function BroadcastTicker() {
  const [messages, setMessages] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    fetchBroadcasts();

    const channel = supabase
      .channel(`broadcast_live_${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'broadcast_messages' }, () => {
        fetchBroadcasts();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (messages.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % messages.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [messages.length]);

  const fetchBroadcasts = async () => {
    const { data } = await supabase
      .from('broadcast_messages')
      .select('*')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(5);

    if (data) setMessages(data);
  };

  if (messages.length === 0) return null;

  const current = messages[currentIndex];

  return (
    <Animated.View 
      entering={SlideInUp}
      exiting={SlideOutUp}
      style={styles.outerContainer}
    >
      <LinearGradient 
        colors={[colors.onSurface, '#1A1A1A']} 
        start={{ x: 0, y: 0 }} 
        end={{ x: 1, y: 0 }}
        style={styles.container}
      >
        <View style={styles.liveIndicator}>
          <View style={styles.ping} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
        
        <View style={styles.content}>
          <Text style={styles.message} numberOfLines={1}>
            {current.content}
          </Text>
        </View>

        <TouchableOpacity style={styles.actionBtn}>
          <Feather name="chevron-right" size={16} color={colors.primary} />
        </TouchableOpacity>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingHorizontal: 16,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.3)',
  },
  ping: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF3B30',
  },
  liveText: {
    fontFamily: 'Inter-Black',
    fontSize: 8,
    color: '#FF3B30',
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    marginHorizontal: 12,
  },
  message: {
    fontFamily: 'Inter-Bold',
    fontSize: 11,
    color: '#FFF',
    letterSpacing: -0.2,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
