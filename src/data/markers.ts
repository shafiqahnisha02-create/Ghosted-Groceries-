import type { FreshId, MarkerDefinition, RecipeSuggestion } from '../game/types';

export const FRESH_ORDER: FreshId[] = ['onion', 'cucumber', 'ginger', 'potato'];

export const FRESH_META: Record<FreshId, { nameMy: string; nameEn: string }> = {
  onion: { nameMy: 'BAWANG MERAH', nameEn: 'ONION' },
  cucumber: { nameMy: 'TIMUN', nameEn: 'CUCUMBER' },
  ginger: { nameMy: 'HALIA', nameEn: 'GINGER' },
  potato: { nameMy: 'KENTANG', nameEn: 'POTATO' },
};

/**
 * 16 physical marker definitions (4 fresh + 12 rotten decoys).
 * Note: Treasure-Tags.pdf was not included in the workspace.
 * Update the `payload` fields below to match your printed Treasure-Tags.pdf QR strings.
 */
export const MARKER_DEFINITIONS: MarkerDefinition[] = [
  // 4 FRESH VEGETABLES
  {
    id: 'fresh-onion',
    payload: 'CARI_KAMI:FRESH:ONION',
    aliases: ['FRESH_ONION', 'BAWANG_FRESH', 'MAGGI_FRESH_01'],
    species: 'onion',
    nameMy: 'BAWANG MERAH',
    nameEn: 'ONION',
    isFresh: true,
    freshId: 'onion',
  },
  {
    id: 'fresh-cucumber',
    payload: 'CARI_KAMI:FRESH:CUCUMBER',
    aliases: ['FRESH_CUCUMBER', 'TIMUN_FRESH', 'MAGGI_FRESH_02'],
    species: 'cucumber',
    nameMy: 'TIMUN',
    nameEn: 'CUCUMBER',
    isFresh: true,
    freshId: 'cucumber',
  },
  {
    id: 'fresh-ginger',
    payload: 'CARI_KAMI:FRESH:GINGER',
    aliases: ['FRESH_GINGER', 'HALIA_FRESH', 'MAGGI_FRESH_03'],
    species: 'ginger',
    nameMy: 'HALIA',
    nameEn: 'GINGER',
    isFresh: true,
    freshId: 'ginger',
  },
  {
    id: 'fresh-potato',
    payload: 'CARI_KAMI:FRESH:POTATO',
    aliases: ['FRESH_POTATO', 'KENTANG_FRESH', 'MAGGI_FRESH_04'],
    species: 'potato',
    nameMy: 'KENTANG',
    nameEn: 'POTATO',
    isFresh: true,
    freshId: 'potato',
  },

  // 12 ROTTEN DECOYS (including haunted versions of all 4 core vegetables + 8 forgotten veggies)
  {
    id: 'rotten-onion',
    payload: 'CARI_KAMI:ROTTEN:ONION',
    aliases: ['ROTTEN_ONION', 'BAWANG_ROTTEN', 'MAGGI_ROTTEN_01'],
    species: 'onion',
    nameMy: 'BAWANG MERAH',
    nameEn: 'ONION',
    isFresh: false,
    variant: 0,
  },
  {
    id: 'rotten-cucumber',
    payload: 'CARI_KAMI:ROTTEN:CUCUMBER',
    aliases: ['ROTTEN_CUCUMBER', 'TIMUN_ROTTEN', 'MAGGI_ROTTEN_02'],
    species: 'cucumber',
    nameMy: 'TIMUN',
    nameEn: 'CUCUMBER',
    isFresh: false,
    variant: 0,
  },
  {
    id: 'rotten-ginger',
    payload: 'CARI_KAMI:ROTTEN:GINGER',
    aliases: ['ROTTEN_GINGER', 'HALIA_ROTTEN', 'MAGGI_ROTTEN_03'],
    species: 'ginger',
    nameMy: 'HALIA',
    nameEn: 'GINGER',
    isFresh: false,
    variant: 0,
  },
  {
    id: 'rotten-potato',
    payload: 'CARI_KAMI:ROTTEN:POTATO',
    aliases: ['ROTTEN_POTATO', 'KENTANG_ROTTEN', 'MAGGI_ROTTEN_04'],
    species: 'potato',
    nameMy: 'KENTANG',
    nameEn: 'POTATO',
    isFresh: false,
    variant: 0,
  },
  {
    id: 'rotten-carrot',
    payload: 'CARI_KAMI:ROTTEN:CARROT',
    aliases: ['ROTTEN_CARROT', 'LOBAK_ROTTEN', 'MAGGI_ROTTEN_05'],
    species: 'carrot',
    nameMy: 'LOBAK MERAH',
    nameEn: 'CARROT',
    isFresh: false,
    variant: 1,
  },
  {
    id: 'rotten-tomato',
    payload: 'CARI_KAMI:ROTTEN:TOMATO',
    aliases: ['ROTTEN_TOMATO', 'TOMATO_ROTTEN', 'MAGGI_ROTTEN_06'],
    species: 'tomato',
    nameMy: 'TOMATO',
    nameEn: 'TOMATO',
    isFresh: false,
    variant: 1,
  },
  {
    id: 'rotten-chilli',
    payload: 'CARI_KAMI:ROTTEN:CHILLI',
    aliases: ['ROTTEN_CHILLI', 'CILI_ROTTEN', 'MAGGI_ROTTEN_07'],
    species: 'chilli',
    nameMy: 'CILI MERAH',
    nameEn: 'CHILLI',
    isFresh: false,
    variant: 1,
  },
  {
    id: 'rotten-eggplant',
    payload: 'CARI_KAMI:ROTTEN:EGGPLANT',
    aliases: ['ROTTEN_EGGPLANT', 'TERUNG_ROTTEN', 'MAGGI_ROTTEN_08'],
    species: 'eggplant',
    nameMy: 'TERUNG',
    nameEn: 'EGGPLANT',
    isFresh: false,
    variant: 2,
  },
  {
    id: 'rotten-garlic',
    payload: 'CARI_KAMI:ROTTEN:GARLIC',
    aliases: ['ROTTEN_GARLIC', 'BAWANG_PUTIH_ROTTEN', 'MAGGI_ROTTEN_09'],
    species: 'garlic',
    nameMy: 'BAWANG PUTIH',
    nameEn: 'GARLIC',
    isFresh: false,
    variant: 2,
  },
  {
    id: 'rotten-broccoli',
    payload: 'CARI_KAMI:ROTTEN:BROCCOLI',
    aliases: ['ROTTEN_BROCCOLI', 'BROKOLI_ROTTEN', 'MAGGI_ROTTEN_10'],
    species: 'broccoli',
    nameMy: 'BROKOLI',
    nameEn: 'BROCCOLI',
    isFresh: false,
    variant: 2,
  },
  {
    id: 'rotten-leek',
    payload: 'CARI_KAMI:ROTTEN:LEEK',
    aliases: ['ROTTEN_LEEK', 'DAUN_BAWANG_ROTTEN', 'MAGGI_ROTTEN_11'],
    species: 'leek',
    nameMy: 'DAUN BAWANG',
    nameEn: 'LEEK',
    isFresh: false,
    variant: 0,
  },
  {
    id: 'rotten-mushroom',
    payload: 'CARI_KAMI:ROTTEN:MUSHROOM',
    aliases: ['ROTTEN_MUSHROOM', 'CENDAWAN_ROTTEN', 'MAGGI_ROTTEN_12'],
    species: 'mushroom',
    nameMy: 'CENDAWAN',
    nameEn: 'MUSHROOM',
    isFresh: false,
    variant: 1,
  },
];

export const RECIPE_SUGGESTIONS: RecipeSuggestion[] = [
  {
    freshId: 'onion',
    titleMalay: 'BAWANG MERAH',
    dish: 'Nasi Goreng Bawang',
    instructions:
      'Goreng bawang hingga keemasan. Masukkan nasi, sayur dan MAGGI CukupRasa.',
  },
  {
    freshId: 'cucumber',
    titleMalay: 'TIMUN',
    dish: 'Kerabu Timun Limau',
    instructions:
      'Gaulkan timun, bawang, cili, perahan limau dan sedikit MAGGI CukupRasa.',
  },
  {
    freshId: 'ginger',
    titleMalay: 'HALIA',
    dish: 'Sup Halia dan Tauhu',
    instructions:
      'Didihkan air bersama halia. Masukkan tauhu, sayur dan MAGGI CukupRasa.',
  },
  {
    freshId: 'potato',
    titleMalay: 'KENTANG',
    dish: 'Kentang Tumis Cili',
    instructions:
      'Rebus kentang hingga hampir empuk. Tumis bersama bawang, cili dan MAGGI CukupRasa hingga masak.',
  },
];
