import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';

import { supabase } from './supabase';

export type Group = {
  id: string;
  name: string;
  inviteCode: string;
  role: 'admin' | 'member';
  memberCount: number;
};

type GroupRow = { id: string; name: string; invite_code: string };

// Modo demonstração: grupos guardados só na memória.
let demoGroups: Group[] = [
  { id: 'bonde-da-serra', name: 'Bonde da Serra', inviteCode: 'GRC7K2', role: 'admin', memberCount: 6 },
];

export async function listMyGroups(): Promise<Group[]> {
  if (!supabase) return demoGroups;
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return [];

  const { data, error } = await supabase
    .from('group_members')
    .select('role, groups!inner(id, name, invite_code, group_members(count))')
    .eq('user_id', uid);
  if (error) throw error;

  type Row = {
    role: 'admin' | 'member';
    groups: GroupRow & { group_members: { count: number }[] };
  };
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.groups.id,
    name: r.groups.name,
    inviteCode: r.groups.invite_code,
    role: r.role,
    memberCount: r.groups.group_members[0]?.count ?? 1,
  }));
}

export async function createGroup(name: string): Promise<Group> {
  const clean = name.trim();
  if (clean.length < 2) throw new Error('Dê um nome ao grupo.');
  if (!supabase) {
    const g: Group = { id: `demo-${Date.now()}`, name: clean, inviteCode: randomCode(), role: 'admin', memberCount: 1 };
    demoGroups = [...demoGroups, g];
    return g;
  }
  const { data, error } = await supabase.rpc('create_group', { group_name: clean });
  if (error) throw new Error(error.message);
  const row = data as GroupRow;
  return { id: row.id, name: row.name, inviteCode: row.invite_code, role: 'admin', memberCount: 1 };
}

export async function joinGroupByCode(code: string): Promise<{ id: string; name: string }> {
  const clean = normalizeCode(code);
  if (clean.length !== 6) throw new Error('O código do convite tem 6 letras e números.');
  if (!supabase) {
    const g = demoGroups.find((x) => x.inviteCode === clean);
    if (!g) throw new Error('Convite inválido.');
    return g;
  }
  const { data, error } = await supabase.rpc('join_group_by_code', { code: clean });
  if (error) throw new Error(/inválido/.test(error.message) ? 'Convite inválido.' : error.message);
  const row = data as GroupRow;
  return { id: row.id, name: row.name };
}

/** Link que abre o app direto na tela de entrar no grupo. */
export function inviteLink(code: string) {
  return Linking.createURL(`/entrar/${code}`);
}

/** Texto da mensagem de convite. Leva o código também, para quem o link não abrir. */
export function inviteMessage(group: Pick<Group, 'name' | 'inviteCode'>) {
  return (
    `Bora pro rolê! Entra no grupo "${group.name}" no Rolê de Moto.\n\n` +
    `Toque no link: ${inviteLink(group.inviteCode)}\n` +
    `Ou abra o app e digite o código: ${group.inviteCode}`
  );
}

/**
 * Abre o WhatsApp com a mensagem pronta para a pessoa escolher o contato ou grupo.
 * O link wa.me abre o app do WhatsApp quando instalado, e o site quando não.
 */
export function shareInviteOnWhatsApp(group: Pick<Group, 'name' | 'inviteCode'>) {
  return Linking.openURL(`https://wa.me/?text=${encodeURIComponent(inviteMessage(group))}`);
}

export function normalizeCode(code: string) {
  return code.replace(/[^a-z0-9]/gi, '').toUpperCase();
}

// Convite aberto antes do login: guardado para aceitar logo depois de entrar.
const PENDING_KEY = 'convite-pendente';
export const savePendingInvite = (code: string) => AsyncStorage.setItem(PENDING_KEY, normalizeCode(code));
export async function takePendingInvite() {
  const code = await AsyncStorage.getItem(PENDING_KEY);
  if (code) await AsyncStorage.removeItem(PENDING_KEY);
  return code;
}

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}
