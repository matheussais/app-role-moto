// Identidade da marca num lugar só. Para trocar o nome ou as cores do app,
// mude aqui (e o ícone em assets/images + app.json).
export const Brand = {
  /** Nome provisório. Em escolha: Salve, Bonde, Pelotão, Comboio. */
  name: 'Rolê de Moto',
  tagline: 'Sua galera no mapa, do primeiro km até a foto no final.',
  /** Laranja de sinalização: botões, trajeto no mapa, destaques. */
  primary: '#FF6A13',
  primaryPressed: '#E85A06',
  /** Tom escuro do asfalto: telas de destaque, modo pilotagem, logo. */
  ink: '#14161A',
  inkSoft: '#22252B',
  /** Cores de apoio. */
  success: '#18A957',
  warning: '#F5A524',
  danger: '#E5372B',
  info: '#2F7DE1',
} as const;
