// Contato de emergência e envio do alerta de queda.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';

import { emergencyMessage } from './crash-detection';
import { supabase } from './supabase';

export type EmergencyContact = { name: string; phone: string };

const KEY = 'contato-emergencia';

export async function getEmergencyContact(): Promise<EmergencyContact | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as EmergencyContact) : null;
  } catch {
    return null;
  }
}

export async function setEmergencyContact(c: EmergencyContact | null) {
  if (c) await AsyncStorage.setItem(KEY, JSON.stringify(c));
  else await AsyncStorage.removeItem(KEY);
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) await supabase.from('profiles').update({ emergency_contact: c }).eq('id', data.user.id);
  }
}

/** Só números, com DDI 55 se faltar. Ex.: "(12) 99123-4567" → "+5512991234567". */
export function normalizePhone(phone: string) {
  const d = phone.replace(/\D/g, '');
  if (!d) return '';
  return d.startsWith('55') && d.length >= 12 ? `+${d}` : `+55${d}`;
}

/**
 * Envia o alerta: avisa o grupo pelo app (tempo real) e abre a mensagem SMS
 * pronta para o contato de emergência.
 *
 * Limite atual: iPhone e Android exigem um toque para enviar o SMS. O envio
 * 100% automático precisa de um serviço no servidor (ex.: função do Supabase
 * com Twilio), já previsto na tabela `crash_alerts`.
 */
export async function sendCrashAlert(myName: string) {
  const pos = await Location.getLastKnownPositionAsync().catch(() => null);
  const lat = pos?.coords.latitude ?? 0;
  const lon = pos?.coords.longitude ?? 0;

  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await supabase.from('crash_alerts').insert({ user_id: data.user.id, latitude: lat, longitude: lon });
    }
  }

  const contact = await getEmergencyContact();
  if (contact && (await SMS.isAvailableAsync())) {
    await SMS.sendSMSAsync([normalizePhone(contact.phone)], emergencyMessage(myName, lat, lon));
  }
  return { contact, lat, lon };
}
