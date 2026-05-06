import React, { createContext, useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { BlurView } from 'expo-blur';
import { AlertTriangle, Info, ShieldAlert, X } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { colors, fonts } from '@adde/ui';
import * as Constants from 'expo-constants';
import Animated, { FadeIn, FadeOut, SlideInUp, SlideOutUp } from 'react-native-reanimated';

type SystemContextType = {
  maintenanceMode: boolean;
  lockdownMode: boolean;
  activeBroadcasts: any[];
};

// Robust Expo Go detection for SDK 55
const executionEnv = (Constants.default || Constants).executionEnvironment;
const appOwnership = (Constants.default || Constants).appOwnership;
const isExpoGo = executionEnv === 'storeClient' || appOwnership === 'expo';

const SystemContext = createContext<SystemContextType>({
  maintenanceMode: false,
  lockdownMode: false,
  activeBroadcasts: []
});

export const useSystem = () => useContext(SystemContext);

export default function SystemProvider({ children }: { children: React.ReactNode }) {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [lockdownMode, setLockdownMode] = useState(false);
  const [activeBroadcasts, setActiveBroadcasts] = useState<any[]>([]);
  const [closedBroadcasts, setClosedBroadcasts] = useState<string[]>([]);

  useEffect(() => {
    async function initSystem() {
      const { data: settings } = await supabase.from('system_settings').select('*').eq('key', 'maintenance_mode').single();
      const { data: lockdown } = await supabase.from('system_settings').select('*').eq('key', 'emergency_lockdown').single();
      const { data: broadcasts } = await supabase.from('broadcasts').select('*').eq('is_active', true).order('created_at', { ascending: false });

      if (settings) setMaintenanceMode(settings.value.enabled);
      if (lockdown) setLockdownMode(lockdown.value.enabled);
      if (broadcasts) setActiveBroadcasts(broadcasts);
    }

    initSystem();

    const channel = supabase
      .channel('system-wide-notifications-mobile')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'system_settings' }, (payload: any) => {
        if (payload.new?.key === 'maintenance_mode') {
          setMaintenanceMode(payload.new.value.enabled);
        }
        if (payload.new?.key === 'emergency_lockdown') {
          setLockdownMode(payload.new.value.enabled);
          if (payload.new.value.enabled) {
            supabase.auth.signOut();
          }
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'broadcasts' }, async () => {
        const { data } = await supabase.from('broadcasts').select('*').eq('is_active', true).order('created_at', { ascending: false });
        if (data) setActiveBroadcasts(data);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const visibleBroadcasts = activeBroadcasts.filter(b => !closedBroadcasts.includes(b.id));

  return (
    <SystemContext.Provider value={{ maintenanceMode, lockdownMode, activeBroadcasts }}>
      {children}

      {/* Emergency Lockdown Overlay */}
      <Modal visible={lockdownMode} transparent animationType="slide">
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.error }]}>
          <BlurView intensity={100} tint="dark" style={StyleSheet.absoluteFill}>
            <View style={styles.maintenanceContainer}>
              <Animated.View entering={FadeIn.delay(300)} style={[styles.iconContainer, { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)' }]}>
                <ShieldAlert size={64} color={colors.white} />
              </Animated.View>
              <Text style={styles.maintenanceTitle}>PLATFORM LOCKDOWN</Text>
              <Text style={[styles.maintenanceText, { color: colors.white }]}>
                A critical security threat has been detected. The platform is currently in Lockdown Mode. All sessions have been terminated for your protection.
              </Text>
              <View style={[styles.statusBadge, { borderColor: 'rgba(255,255,255,0.3)' }]}>
                <Text style={[styles.statusText, { color: colors.white }]}>DEFENSE PROTOCOL: ACTIVE</Text>
              </View>
            </View>
          </BlurView>
        </View>
      </Modal>

      {/* Maintenance Overlay */}
      <Modal visible={maintenanceMode && !lockdownMode} transparent animationType="fade">
        <BlurView intensity={100} tint="dark" style={StyleSheet.absoluteFill}>
          <View style={styles.maintenanceContainer}>
            <View style={styles.iconContainer}>
              <AlertTriangle size={48} color={colors.warning} />
            </View>
            <Text style={styles.maintenanceTitle}>Under Maintenance</Text>
            <Text style={styles.maintenanceText}>
              The ADDE Engine is undergoing a scheduled upgrade. We'll be back shortly to provide you with an even better experience.
            </Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>SYSTEM: OFFLINE</Text>
            </View>
          </View>
        </BlurView>
      </Modal>

      {/* Broadcast Banners */}
      <View style={styles.broadcastContainer} pointerEvents="box-none">
        {visibleBroadcasts.map((broadcast, index) => (
          <Animated.View 
            key={broadcast.id} 
            entering={SlideInUp.delay(index * 100)} 
            exiting={FadeOut}
            style={[
              styles.broadcastCard,
              { backgroundColor: broadcast.level === 'error' ? 'rgba(239, 68, 68, 0.1)' : broadcast.level === 'warning' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)' },
              { borderColor: broadcast.level === 'error' ? 'rgba(239, 68, 68, 0.2)' : broadcast.level === 'warning' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)' }
            ]}
          >
            <View style={styles.broadcastIcon}>
              {broadcast.level === 'error' ? <ShieldAlert size={20} color={colors.error} /> : 
               broadcast.level === 'warning' ? <AlertTriangle size={20} color={colors.warning} /> : 
               <Info size={20} color={colors.secondary} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.broadcastTitle}>{broadcast.title}</Text>
              <Text style={styles.broadcastMsg}>{broadcast.message}</Text>
            </View>
            <TouchableOpacity 
              onPress={() => setClosedBroadcasts(prev => [...prev, broadcast.id])}
              style={styles.closeBtn}
            >
              <X size={16} color={colors.onBackground} opacity={0.5} />
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>
    </SystemContext.Provider>
  );
}

const styles = StyleSheet.create({
  maintenanceContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
    marginBottom: 32,
  },
  maintenanceTitle: {
    fontSize: 28,
    fontFamily: fonts.headline,
    fontWeight: '900',
    color: colors.white,
    marginBottom: 16,
    textAlign: 'center',
  },
  maintenanceText: {
    fontSize: 16,
    fontFamily: fonts.body,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 48,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  statusText: {
    fontSize: 10,
    fontFamily: fonts.headline,
    fontWeight: '900',
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 1,
  },
  broadcastText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.onBackground,
  },
  modalContent: {
    backgroundColor: colors.surface,
    padding: 32,
    borderRadius: 32,
    width: '90%',
    alignItems: 'center',
  },
  closeBtn: {
    padding: 8,
  },
  modalTitle: {
    fontFamily: fonts.headline,
  },
  broadcastContainer: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    zIndex: 1000,
  },
  broadcastCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  broadcastIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  broadcastTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.white,
    marginBottom: 2,
  },
  broadcastMsg: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 16,
  },
});
