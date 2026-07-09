import { create } from 'zustand';

export type MediaType = 'vhs' | 'game';

export interface GameItem {
  id: string;
  name: string;
  type: MediaType;
  url: string;
  icon: string;
}

export const BOOKSHELF_ITEMS: GameItem[] = [
  { id: 'vhs_wiki', name: 'Wikipedia', type: 'vhs', url: 'https://pt.wikipedia.org/wiki/Sistema_operativo', icon: '📼' },
  { id: 'vhs_33xl', name: '33XL System', type: 'vhs', url: 'https://33xl-system-website.vercel.app/', icon: '📼' },
  { id: 'vhs_ram', name: 'Repo Access', type: 'vhs', url: 'https://repo-access-manager.vercel.app/', icon: '📼' },
  { id: 'vhs_hydro', name: 'HydroPush', type: 'vhs', url: 'https://hydropush-app.vercel.app/', icon: '📼' },
  { id: 'vhs_secure', name: 'Secure Flag', type: 'vhs', url: 'https://secure-flag-projeto-ctf.vercel.app/', icon: '📼' },
  { id: 'vhs_pte', name: 'PhotoTestEngine', type: 'vhs', url: 'https://photo-test-engine.vercel.app/', icon: '📼' },
  { id: 'vhs_sic', name: 'Banco SIC Mundus', type: 'vhs', url: 'https://banco-sic-mundus.vercel.app/', icon: '📼' },
  { id: 'vhs_trymon', name: 'Trymon OS', type: 'vhs', url: 'https://trymon-os.vercel.app/', icon: '📼' },
  { id: 'game_whisper', name: 'Whisper Valley', type: 'game', url: 'https://whisper-valley-rebuild.vercel.app/', icon: '💾' },
  { id: 'game_pandora', name: 'Self Pandora', type: 'game', url: 'https://self-pandora-game.vercel.app/', icon: '💾' }
];

export type InventoryType = 'bookshelf' | 'main' | 'hotbar';

interface GameState {
  bookshelfInventory: (GameItem | null)[];
  mainInventory: (GameItem | null)[];
  hotbar: (GameItem | null)[];
  activeHandItemIndex: number | null;
  
  bookshelfOpen: boolean;
  inventoryOpen: boolean;
  tvContent: GameItem | null;
  tvFullscreen: boolean;
  interactionTarget: string | null;
  interactionMsg: string;
  activePcProject: string | null;
  
  // Actions
  setInteraction: (target: string | null, msg: string) => void;
  setActivePcProject: (url: string | null) => void;
  toggleBookshelf: (open?: boolean) => void;
  toggleInventory: (open?: boolean) => void;
  
  // New Inventory Actions
  setItem: (type: InventoryType, index: number, item: GameItem | null) => void;
  swapItems: (type1: InventoryType, idx1: number, type2: InventoryType, idx2: number) => void;
  equipItem: (index: number | null) => void;
  cycleHandItem: (direction: 1 | -1) => void;
  
  // Interactions
  insertIntoVHS: () => void;
  insertIntoGameConsole: () => void;
  ejectTVContent: () => void;
  toggleFullscreenTV: (fullscreen?: boolean) => void;
}

const initialBookshelf = Array(27).fill(null);
BOOKSHELF_ITEMS.forEach((item, i) => {
  if (i < 27) initialBookshelf[i] = item;
});

export const useGameStore = create<GameState>((set, get) => ({
  bookshelfInventory: initialBookshelf,
  mainInventory: Array(27).fill(null),
  hotbar: Array(9).fill(null),
  activeHandItemIndex: null,

  bookshelfOpen: false,
  inventoryOpen: false,
  tvContent: null,
  tvFullscreen: false,
  interactionTarget: null,
  interactionMsg: '',
  activePcProject: null,

  setInteraction: (target, msg) => set({ interactionTarget: target, interactionMsg: msg }),
  setActivePcProject: (url) => set({ activePcProject: url }),

  toggleBookshelf: (open) => set((state) => ({ 
    bookshelfOpen: open !== undefined ? open : !state.bookshelfOpen 
  })),

  toggleInventory: (open) => set((state) => ({ 
    inventoryOpen: open !== undefined ? open : !state.inventoryOpen 
  })),

  setItem: (type, index, item) => set((state) => {
    if (type === 'bookshelf') {
      const arr = [...state.bookshelfInventory];
      arr[index] = item;
      return { bookshelfInventory: arr };
    } else if (type === 'main') {
      const arr = [...state.mainInventory];
      arr[index] = item;
      return { mainInventory: arr };
    } else if (type === 'hotbar') {
      const arr = [...state.hotbar];
      arr[index] = item;
      let active = state.activeHandItemIndex;
      if (item === null && active === index) active = null;
      return { hotbar: arr, activeHandItemIndex: active };
    }
    return state;
  }),

  swapItems: (type1, idx1, type2, idx2) => set((state) => {
    const getArr = (t: InventoryType) => t === 'bookshelf' ? [...state.bookshelfInventory] : t === 'main' ? [...state.mainInventory] : [...state.hotbar];
    const newStore: Partial<GameState> = {};
    
    if (type1 === type2) {
      const arr = getArr(type1);
      const temp = arr[idx1];
      arr[idx1] = arr[idx2];
      arr[idx2] = temp;
      if (type1 === 'bookshelf') newStore.bookshelfInventory = arr;
      if (type1 === 'main') newStore.mainInventory = arr;
      if (type1 === 'hotbar') newStore.hotbar = arr;
    } else {
      const a1 = getArr(type1);
      const a2 = getArr(type2);
      const temp = a1[idx1];
      a1[idx1] = a2[idx2];
      a2[idx2] = temp;
      
      if (type1 === 'bookshelf') newStore.bookshelfInventory = a1;
      if (type1 === 'main') newStore.mainInventory = a1;
      if (type1 === 'hotbar') newStore.hotbar = a1;
      
      if (type2 === 'bookshelf') newStore.bookshelfInventory = a2;
      if (type2 === 'main') newStore.mainInventory = a2;
      if (type2 === 'hotbar') newStore.hotbar = a2;
    }
    
    // Check if active hand item got swapped out
    let active = state.activeHandItemIndex;
    if (type1 === 'hotbar' && idx1 === active) {
        if (type2 !== 'hotbar') active = null;
        else active = idx2; // It moved to idx2 in hotbar
    } else if (type2 === 'hotbar' && idx2 === active) {
        if (type1 !== 'hotbar') active = null;
        else active = idx1;
    }
    newStore.activeHandItemIndex = active;
    
    return newStore;
  }),

  equipItem: (index) => set((state) => ({
    activeHandItemIndex: state.activeHandItemIndex === index ? null : index
  })),

  cycleHandItem: (direction) => set((state) => {
    let current = state.activeHandItemIndex !== null ? state.activeHandItemIndex : 0;
    current += direction;
    if (current > 8) current = 0;
    if (current < 0) current = 8;
    return { activeHandItemIndex: current };
  }),

  insertIntoVHS: () => set((state) => {
    if (state.tvContent) return state;
    if (state.activeHandItemIndex === null) return state;
    const item = state.hotbar[state.activeHandItemIndex];
    if (item && item.type === 'vhs') {
      const newHotbar = [...state.hotbar];
      newHotbar[state.activeHandItemIndex] = null;
      return {
        tvContent: item,
        hotbar: newHotbar,
        activeHandItemIndex: null
      };
    }
    return state;
  }),

  insertIntoGameConsole: () => set((state) => {
    if (state.tvContent) return state;
    if (state.activeHandItemIndex === null) return state;
    const item = state.hotbar[state.activeHandItemIndex];
    if (item && item.type === 'game') {
      const newHotbar = [...state.hotbar];
      newHotbar[state.activeHandItemIndex] = null;
      return {
        tvContent: item,
        hotbar: newHotbar,
        activeHandItemIndex: null
      };
    }
    return state;
  }),

  ejectTVContent: () => set((state) => {
    if (!state.tvContent) return state;
    // Try hotbar
    let emptySlot = state.hotbar.findIndex(s => s === null);
    if (emptySlot !== -1) {
      const h = [...state.hotbar];
      h[emptySlot] = state.tvContent;
      return { tvContent: null, hotbar: h };
    }
    // Try main
    emptySlot = state.mainInventory.findIndex(s => s === null);
    if (emptySlot !== -1) {
      const m = [...state.mainInventory];
      m[emptySlot] = state.tvContent;
      return { tvContent: null, mainInventory: m };
    }
    return state;
  }),

  toggleFullscreenTV: (fullscreen) => set((state) => ({
    tvFullscreen: fullscreen !== undefined ? fullscreen : !state.tvFullscreen
  }))
}));
