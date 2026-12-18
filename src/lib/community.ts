// Comunidade: oficinas avaliadas, marketplace de peças e páginas de moto clube.
// Modo demonstração: dados de exemplo na memória (lugares e pessoas fictícios).
// Com Supabase: tabelas `workshops`, `workshop_reviews`, `listings`, `clubs` (0004).
import { Linking } from 'react-native';
import { useSyncExternalStore } from 'react';

import { ME } from './sample-data';
import { supabase } from './supabase';

function store<T>(initial: T) {
  let value = initial;
  const ls = new Set<() => void>();
  return {
    get: () => value,
    set: (next: T) => {
      value = next;
      ls.forEach((l) => l());
    },
    use: () =>
      useSyncExternalStore(
        (l) => {
          ls.add(l);
          return () => ls.delete(l);
        },
        () => value,
        () => value,
      ),
  };
}

// ---------- Oficinas ----------

export type Review = {
  id: string;
  author: string;
  stars: number;
  text: string;
  date: string;
};
export type Workshop = {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  specialties: string[];
  reviews: Review[];
};

const workshops = store<Workshop[]>(
  supabase
    ? []
    : [
        {
          id: 'of1',
          name: 'Garagem 636 Motos',
          city: 'São José dos Campos',
          address: 'Av. exemplo, 1200 · Jardim Satélite',
          phone: '5512999990001',
          specialties: ['Esportivas', 'Injeção', 'Suspensão'],
          reviews: [
            {
              id: 'r1',
              author: 'Juliana',
              stars: 5,
              text: 'Acertaram a suspensão da MT-07, ficou outra moto.',
              date: '2026-11-20',
            },
            {
              id: 'r2',
              author: 'Rafa',
              stars: 5,
              text: 'Preço justo e explicam tudo.',
              date: '2026-10-02',
            },
            {
              id: 'r3',
              author: 'Dudu',
              stars: 4,
              text: 'Demorou um dia a mais, mas serviço bom.',
              date: '2026-09-15',
            },
          ],
        },
        {
          id: 'of2',
          name: 'Vale Moto Center',
          city: 'São José dos Campos',
          address: 'Rua exemplo, 455 · Centro',
          phone: '5512999990002',
          specialties: ['Revisão', 'Pneus', 'Relação'],
          reviews: [
            {
              id: 'r4',
              author: 'Bia',
              stars: 4,
              text: 'Troca de pneu rápida, tinha o modelo em estoque.',
              date: '2026-12-01',
            },
            {
              id: 'r5',
              author: 'Japa',
              stars: 4,
              text: 'Bom para revisão do dia a dia.',
              date: '2026-08-11',
            },
          ],
        },
        {
          id: 'of3',
          name: 'Serra Custom & Trail',
          city: 'Taubaté',
          address: 'Estrada exemplo, km 3',
          phone: '5512999990003',
          specialties: ['Big trail', 'Acessórios', 'Elétrica'],
          reviews: [
            {
              id: 'r6',
              author: 'Gui',
              stars: 5,
              text: 'Instalaram as malas e o protetor de motor certinho.',
              date: '2026-11-28',
            },
          ],
        },
      ],
);

export const useWorkshops = workshops.use;

export function rating(w: Workshop) {
  if (!w.reviews.length) return null;
  return Math.round((w.reviews.reduce((s, r) => s + r.stars, 0) / w.reviews.length) * 10) / 10;
}

export async function reviewWorkshop(id: string, stars: number, text: string) {
  const review: Review = {
    id: `r${Date.now()}`,
    author: ME.name,
    stars,
    text,
    date: new Date().toISOString().slice(0, 10),
  };
  if (supabase) {
    const { error } = await supabase.from('workshop_reviews').upsert({ workshop_id: id, stars, text });
    if (error) throw new Error(error.message);
  }
  workshops.set(workshops.get().map((w) => (w.id === id ? { ...w, reviews: [review, ...w.reviews] } : w)));
}

export async function suggestWorkshop(input: Pick<Workshop, 'name' | 'city' | 'address' | 'phone' | 'specialties'>) {
  if (supabase) {
    const { error } = await supabase.from('workshops').insert({
      name: input.name,
      city: input.city,
      address: input.address,
      phone: input.phone,
      specialties: input.specialties,
    });
    if (error) throw new Error(error.message);
  }
  workshops.set([...workshops.get(), { ...input, id: `of${Date.now()}`, reviews: [] }]);
}

export const callOnWhatsApp = (phone: string, text: string) =>
  Linking.openURL(`https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`);

// ---------- Marketplace ----------

export type ListingCategory = 'pecas' | 'equipamentos' | 'acessorios';
export const CATEGORY_LABEL: Record<ListingCategory, string> = {
  pecas: 'Peças',
  equipamentos: 'Equipamentos',
  acessorios: 'Acessórios',
};

export type Listing = {
  id: string;
  title: string;
  category: ListingCategory;
  priceBRL: number;
  condition: 'novo' | 'usado';
  city: string;
  sellerName: string;
  sellerPhone: string;
  description: string;
  /** Moto com que a peça é compatível, se for o caso. */
  fits?: string;
  color: string;
};

const listings = store<Listing[]>(
  supabase
    ? []
    : [
        {
          id: 'l1',
          title: 'Escapamento esportivo ZX-6R 2009–2016',
          category: 'pecas',
          priceBRL: 1900,
          condition: 'usado',
          city: 'São José dos Campos',
          sellerName: 'Rafa',
          sellerPhone: '5512999990010',
          description: 'Ponteira com db killer, sem amassados.',
          fits: 'Kawasaki ZX-6R',
          color: '#3f3f46',
        },
        {
          id: 'l2',
          title: 'Capacete tamanho 58, pouco uso',
          category: 'equipamentos',
          priceBRL: 1250,
          condition: 'usado',
          city: 'Jacareí',
          sellerName: 'Bia',
          sellerPhone: '5512999990011',
          description: 'Viseira fumê extra. Nunca caiu.',
          color: '#1d4ed8',
        },
        {
          id: 'l3',
          title: 'Jaqueta de cordura com proteção, G',
          category: 'equipamentos',
          priceBRL: 480,
          condition: 'usado',
          city: 'Taubaté',
          sellerName: 'Gui',
          sellerPhone: '5512999990012',
          description: 'Forro removível, impermeável.',
          color: '#15803d',
        },
        {
          id: 'l4',
          title: 'Suporte de celular com carregador USB',
          category: 'acessorios',
          priceBRL: 120,
          condition: 'novo',
          city: 'São José dos Campos',
          sellerName: 'Léo',
          sellerPhone: '5512999990013',
          description: 'Na caixa. Encaixe no guidão de 22 mm.',
          color: '#b45309',
        },
        {
          id: 'l5',
          title: 'Kit relação DID para MT-07',
          category: 'pecas',
          priceBRL: 690,
          condition: 'novo',
          city: 'São José dos Campos',
          sellerName: 'Juliana',
          sellerPhone: '5512999990014',
          description: 'Comprei o errado, sem uso.',
          fits: 'Yamaha MT-07',
          color: '#7c3aed',
        },
      ],
);

export const useListings = listings.use;

export async function createListing(input: Omit<Listing, 'id' | 'sellerName' | 'color'>) {
  if (supabase) {
    const { error } = await supabase.from('listings').insert({
      title: input.title,
      category: input.category,
      price_brl: input.priceBRL,
      condition: input.condition,
      city: input.city,
      seller_phone: input.sellerPhone,
      description: input.description,
      fits: input.fits ?? null,
    });
    if (error) throw new Error(error.message);
  }
  listings.set([{ ...input, id: `l${Date.now()}`, sellerName: ME.name, color: '#e3342b' }, ...listings.get()]);
}

// ---------- Moto clubes ----------

export type Club = {
  id: string;
  name: string;
  city: string;
  description: string;
  founded: number;
  color: string;
  memberIds: string[];
  /** Rolês marcados ou feitos pelo clube (ids de eventos) e histórico simples. */
  history: { date: string; title: string; km: number; riders: number }[];
  openToJoin: boolean;
};

const clubs = store<Club[]>(
  supabase
    ? []
    : [
        {
          id: 'c1',
          name: 'Bonde da Serra MC',
          city: 'São José dos Campos',
          description: 'Rolês de fim de semana pela Serra da Mantiqueira e Litoral Norte. Ninguém fica pra trás.',
          founded: 2019,
          color: '#e3342b',
          memberIds: ['mt', 'ju', 'ra', 'du', 'bi', 'ja'],
          history: [
            { date: '2026-11-22', title: 'Estrada da Graciosa', km: 61, riders: 5 },
            { date: '2026-11-01', title: 'Rio-Santos até Paraty', km: 74, riders: 3 },
            { date: '2026-10-04', title: 'Volta da Mantiqueira', km: 270, riders: 4 },
            { date: '2026-09-13', title: 'SP-50 de madrugada', km: 92, riders: 7 },
          ],
          openToJoin: true,
        },
        {
          id: 'c2',
          name: 'Trail Vale do Paraíba',
          city: 'Taubaté',
          description: 'Big trail, estrada de terra e cachoeira. Saídas mensais.',
          founded: 2021,
          color: '#0e7490',
          memberIds: ['gu', 'fe', 'ca'],
          history: [
            {
              date: '2026-12-06',
              title: 'Estrada do Pico do Itapeva',
              km: 112,
              riders: 9,
            },
          ],
          openToJoin: true,
        },
      ],
);

export const useClubs = clubs.use;

export async function requestToJoinClub(clubId: string) {
  if (supabase) {
    const { error } = await supabase.from('club_members').insert({ club_id: clubId, status: 'pendente' });
    if (error) throw new Error(error.message);
    return 'pendente' as const;
  }
  clubs.set(clubs.get().map((c) => (c.id === clubId ? { ...c, memberIds: [...c.memberIds, ME.id] } : c)));
  return 'membro' as const;
}
