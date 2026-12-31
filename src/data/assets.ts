/**
 * Centralized asset paths for CARI KAMI — THE FORGOTTEN ONES.
 *
 * Official campaign assets supplied by creator:
 *   - MAGGI Cukup Rasa logo: /assets/aistudio/Untitled-1_347327e8.png
 *   - Core character sprites (fresh happy + peeled evil): /assets/characters/*.png
 *     (cleanly extracted with edge-preserving transparency from character_30d1894b.png)
 */

export const ASSETS = {
  maggiLogo: '/assets/aistudio/Untitled-1_347327e8.png',
  landingBackground: '/src/assets/images/landing_fridge_bg_1798682181712.jpg',
  darkRoomInterior: '/src/assets/images/darkroom_fridge_interior_1798682183748.jpg',
  freshSprites: {
    onion: '/assets/characters/onion-fresh.png',
    cucumber: '/assets/characters/cucumber-fresh.png',
    ginger: '/assets/characters/ginger-fresh.png',
    potato: '/assets/characters/potato-fresh.png',
  },
  rottenSprites: {
    onion: '/assets/characters/onion-rotten.png',
    cucumber: '/assets/characters/cucumber-rotten.png',
    ginger: '/assets/characters/ginger-rotten.png',
    potato: '/assets/characters/potato-rotten.png',
  },
} as const;
