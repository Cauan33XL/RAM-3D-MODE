import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Player } from './Player';
import { Room } from './Room';
import { EffectComposer, HueSaturation, Noise, Vignette } from '@react-three/postprocessing';
import { useGameStore, InventoryType, GameItem } from '../store/useGameStore';

export function Scene3D({ isDark = true }: { isDark?: boolean }) {
  const [start, setStart] = useState(false);
  
  const bookshelfInventory = useGameStore(state => state.bookshelfInventory);
  const mainInventory = useGameStore(state => state.mainInventory);
  const hotbar = useGameStore(state => state.hotbar);
  const activeHandItemIndex = useGameStore(state => state.activeHandItemIndex);
  
  const bookshelfOpen = useGameStore(state => state.bookshelfOpen);
  const inventoryOpen = useGameStore(state => state.inventoryOpen);
  const interactionMsg = useGameStore(state => state.interactionMsg);
  
  const toggleBookshelf = useGameStore(state => state.toggleBookshelf);
  const toggleInventory = useGameStore(state => state.toggleInventory);
  const setItem = useGameStore(state => state.setItem);
  const equipItem = useGameStore(state => state.equipItem);
  const cycleHandItem = useGameStore(state => state.cycleHandItem);

  const activeItem = activeHandItemIndex !== null ? hotbar[activeHandItemIndex] : null;

  // Cursor state for drag & drop
  const [cursorItem, setCursorItem] = useState<{ item: GameItem, source: InventoryType, index: number } | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && start) {
        e.preventDefault();
        document.exitPointerLock();
        toggleInventory();
      }
    };
    
    const handleWheel = (e: WheelEvent) => {
      if (start && !bookshelfOpen && !inventoryOpen) {
        if (e.deltaY > 0) {
          cycleHandItem(1);
        } else if (e.deltaY < 0) {
          cycleHandItem(-1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', handleWheel);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleWheel);
    };
  }, [start, toggleInventory, bookshelfOpen, inventoryOpen, cycleHandItem]);

  useEffect(() => {
    if (bookshelfOpen || inventoryOpen) {
      document.exitPointerLock();
    } else {
      // Put cursor item back if menu closes unexpectedly
      if (cursorItem) {
        const sourceArr = cursorItem.source === 'bookshelf' ? bookshelfInventory : cursorItem.source === 'main' ? mainInventory : hotbar;
        if (sourceArr[cursorItem.index] === null) {
          setItem(cursorItem.source, cursorItem.index, cursorItem.item);
        } else {
          const emptyMain = mainInventory.findIndex(s => s === null);
          if (emptyMain !== -1) setItem('main', emptyMain, cursorItem.item);
        }
        setCursorItem(null);
      }
    }
  }, [bookshelfOpen, inventoryOpen]); // removed cursorItem from deps to avoid loop

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (cursorItem) {
        setMousePos({ x: e.clientX, y: e.clientY });
      }
    };
    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [cursorItem]);

  const handleCloseMenu = () => {
    if (cursorItem) {
      const sourceArr = cursorItem.source === 'bookshelf' ? bookshelfInventory : cursorItem.source === 'main' ? mainInventory : hotbar;
      if (sourceArr[cursorItem.index] === null) {
        setItem(cursorItem.source, cursorItem.index, cursorItem.item);
      } else {
        const emptyMain = mainInventory.findIndex(s => s === null);
        if (emptyMain !== -1) setItem('main', emptyMain, cursorItem.item);
      }
      setCursorItem(null);
    }
    toggleInventory(false);
    toggleBookshelf(false);
  };

  const handleSlotClick = (type: InventoryType, index: number, slotItem: GameItem | null) => {
    if (!cursorItem) {
      if (slotItem) {
        // Pick up
        setCursorItem({ item: slotItem, source: type, index });
        setItem(type, index, null);
      }
    } else {
      if (slotItem) {
        // Swap
        setItem(type, index, cursorItem.item);
        setCursorItem({ item: slotItem, source: type, index });
      } else {
        // Drop
        setItem(type, index, cursorItem.item);
        setCursorItem(null);
      }
    }
  };

  const renderSlot = (type: InventoryType, index: number, item: GameItem | null, isHotbar: boolean = false) => {
    const isActive = isHotbar && activeHandItemIndex === index;
    const darkClass = isActive ? 'bg-white text-black border-white' : 'bg-black border-white hover:bg-white hover:text-black text-white';
    const lightClass = isActive ? 'bg-black text-white border-black' : 'bg-white border-black hover:bg-black hover:text-white text-black';
    
    return (
      <div 
        key={`${type}-${index}`} 
        onClick={() => {
          // If shift click or right click, we could equip, but left click is for moving.
          handleSlotClick(type, index, item);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          if (isHotbar && item && !cursorItem) {
            equipItem(index);
          }
        }}
        className={`aspect-square border flex flex-col items-center justify-center transition-colors cursor-pointer group relative ${isDark ? darkClass : lightClass} ${cursorItem ? 'hover:bg-white/20' : ''}`}
        title={item ? item.name : 'Vazio'}
      >
        {item && (
          <>
            <span className="text-3xl grayscale group-hover:grayscale-0 transition-all">{item.icon}</span>
            <span className="text-[8px] font-['Xirod'] text-center mt-2 opacity-50 group-hover:opacity-100">{item.name.substring(0, 10)}</span>
          </>
        )}
      </div>
    );
  };

  return (
    <div className={`w-full h-full relative ${isDark ? 'bg-neutral-900' : 'bg-white'}`}>
      <Canvas id="game-canvas" shadows camera={{ position: [0, 1.8, 3] }} style={{ background: isDark ? 'black' : 'white' }}>
        <ambientLight intensity={isDark ? 0.5 : 0.8} />
        <spotLight position={[0, 4, 0]} angle={0.8} penumbra={1} castShadow intensity={2} />
        
        <EffectComposer>
          <HueSaturation saturation={-1} />
          <Noise opacity={0.35} />
          <Vignette eskil={false} offset={0.1} darkness={isDark ? 0 : 0.5} />
        </EffectComposer>

        <Room isDark={isDark} />
        {start && <Player />}
      </Canvas>

      {!start && (
        <div className={`absolute inset-0 z-10 flex flex-col items-center justify-center ${isDark ? 'bg-black bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-neutral-900 to-black' : 'bg-white bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-neutral-100 to-white'}`}>
          <div className={`absolute inset-4 border pointer-events-none ${isDark ? 'border-white/10' : 'border-black/10'}`}></div>
          <div className={`absolute inset-5 border pointer-events-none ${isDark ? 'border-white/5' : 'border-black/5'}`}></div>
          
          <div className="relative z-10 flex flex-col items-center justify-center p-12 max-w-3xl text-center">
            <div className="flex items-center justify-center w-full mb-8 opacity-70">
              <div className={`h-[1px] bg-gradient-to-r from-transparent via-${isDark ? 'white' : 'black'}/40 to-transparent flex-1`}></div>
              <div className={`w-2 h-2 rotate-45 ${isDark ? 'bg-white' : 'bg-black'} mx-6 shadow-[0_0_10px_rgba(255,255,255,0.5)]`}></div>
              <div className={`h-[1px] bg-gradient-to-r from-transparent via-${isDark ? 'white' : 'black'}/40 to-transparent flex-1`}></div>
            </div>

            <h1 className={`text-5xl md:text-6xl font-['Xirod'] tracking-tighter mb-4 uppercase ${isDark ? 'text-white' : 'text-black'}`}>
              R.A.M - MODO 3D
            </h1>
            <p className={`text-base md:text-lg font-serif italic mb-14 uppercase tracking-widest max-w-md ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>EXPERIÊNCIA INTERATIVA</p>
            
            <div className={`space-y-8 font-serif text-lg md:text-xl leading-relaxed mb-20 ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
              <p>
                Utilize <kbd className={`font-mono font-bold tracking-widest border px-3 py-1 rounded-sm mx-1 ${isDark ? 'text-white border-white/30 bg-white/5' : 'text-black border-black/30 bg-black/5'}`}>W</kbd> 
                <kbd className={`font-mono font-bold tracking-widest border px-3 py-1 rounded-sm mx-1 ${isDark ? 'text-white border-white/30 bg-white/5' : 'text-black border-black/30 bg-black/5'}`}>A</kbd> 
                <kbd className={`font-mono font-bold tracking-widest border px-3 py-1 rounded-sm mx-1 ${isDark ? 'text-white border-white/30 bg-white/5' : 'text-black border-black/30 bg-black/5'}`}>S</kbd> 
                <kbd className={`font-mono font-bold tracking-widest border px-3 py-1 rounded-sm mx-1 ${isDark ? 'text-white border-white/30 bg-white/5' : 'text-black border-black/30 bg-black/5'}`}>D</kbd> para caminhar e o mouse para observar.
              </p>
              <p className={`text-base italic max-w-lg mx-auto leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Aproxime-se dos objetos interativos (Videogame, Aparelho VHS, Computador ou Estante) e aperte <kbd className={`font-mono font-bold tracking-widest border px-2 py-0.5 rounded-sm mx-1 ${isDark ? 'text-white border-white/30 bg-white/5' : 'text-black border-black/30 bg-black/5'}`}>E</kbd> para interagir.
              </p>
            </div>

            <button 
              onClick={() => {
                const canvas = document.querySelector('#game-canvas') as HTMLCanvasElement;
                if (canvas) canvas.requestPointerLock();
                setStart(true);
              }}
              className={`group relative px-10 py-5 font-serif font-bold text-sm tracking-[0.3em] uppercase transition-all duration-300 overflow-hidden border ${isDark ? 'text-white border-white/30 hover:bg-white hover:text-black hover:border-white' : 'text-black border-black/30 hover:bg-black hover:text-white hover:border-black'}`}
            >
              <span className="relative z-10">EXPLORAR O QUARTO</span>
            </button>
            
            <div className="flex items-center justify-center w-full mt-16 opacity-70">
              <div className={`h-[1px] bg-gradient-to-r from-transparent via-${isDark ? 'white' : 'black'}/40 to-transparent flex-1`}></div>
              <div className={`w-1.5 h-1.5 rotate-45 border ${isDark ? 'border-white/60' : 'border-black/60'} mx-6`}></div>
              <div className={`h-[1px] bg-gradient-to-r from-transparent via-${isDark ? 'white' : 'black'}/40 to-transparent flex-1`}></div>
            </div>
          </div>
        </div>
      )}

      {start && (
        <>
          {/* MENUS UNIFICADOS */}
          {(bookshelfOpen || inventoryOpen) && (
            <div className="absolute inset-0 z-[999999] flex items-center justify-center bg-black/80 backdrop-blur-md pointer-events-auto select-none">
              <div className={`border-2 p-6 shadow-[0_0_30px_rgba(255,255,255,0.2)] max-w-4xl w-[95%] lg:w-full max-h-[90vh] overflow-y-auto ${isDark ? 'bg-black border-white' : 'bg-white border-black'}`}>
                <div className={`flex justify-between items-center mb-6 border-b-2 pb-4 ${isDark ? 'border-white' : 'border-black'}`}>
                  <h3 className={`text-lg sm:text-xl font-['Xirod'] tracking-[0.2em] ${isDark ? 'text-white' : 'text-black'}`}>
                    {bookshelfOpen ? 'ESTANTE & INVENTÁRIO' : 'INVENTÁRIO'}
                  </h3>
                  <button onClick={handleCloseMenu} className={`font-['Xirod'] text-xl transition-colors ${isDark ? 'text-white hover:text-neutral-400' : 'text-black hover:text-neutral-600'}`}>X</button>
                </div>
                
                <div className="flex flex-col gap-8">
                  {/* BOOKSHELF */}
                  {bookshelfOpen && (
                    <div>
                      <h4 className={`text-sm font-['Xirod'] mb-3 opacity-70 ${isDark ? 'text-white' : 'text-black'}`}>ESTANTE</h4>
                      <div className="grid grid-cols-9 gap-2">
                        {bookshelfInventory.map((item, i) => renderSlot('bookshelf', i, item))}
                      </div>
                    </div>
                  )}

                  {/* MAIN INVENTORY */}
                  <div>
                    <h4 className={`text-sm font-['Xirod'] mb-3 opacity-70 ${isDark ? 'text-white' : 'text-black'}`}>MOCHILA</h4>
                    <div className="grid grid-cols-9 gap-2">
                      {mainInventory.map((item, i) => renderSlot('main', i, item))}
                    </div>
                  </div>

                  {/* HOTBAR */}
                  <div>
                    <h4 className={`text-sm font-['Xirod'] mb-3 opacity-70 flex items-center gap-2 ${isDark ? 'text-white' : 'text-black'}`}>
                      MÃO (ATALHOS) 
                      <span className="text-[10px] opacity-50 lowercase tracking-normal font-sans">(clique com botão direito para equipar)</span>
                    </h4>
                    <div className="grid grid-cols-9 gap-2 mt-2">
                      {hotbar.map((item, i) => renderSlot('hotbar', i, item, true))}
                    </div>
                  </div>

                </div>
                
                <div className={`mt-8 text-center text-[10px] sm:text-xs font-['Xirod'] tracking-widest uppercase ${isDark ? 'text-white' : 'text-black'}`}>
                  Clique para Mover Itens | <kbd className={`px-2 py-1 mx-1 ${isDark ? 'bg-white text-black' : 'bg-black text-white'}`}>TAB</kbd> ou <kbd className={`px-2 py-1 mx-1 ${isDark ? 'bg-white text-black' : 'bg-black text-white'}`}>ESC</kbd> para fechar
                </div>
              </div>
            </div>
          )}

          {/* FLOATING CURSOR ITEM */}
          {cursorItem && (bookshelfOpen || inventoryOpen) && (
            <div 
              className={`fixed z-[9999999] pointer-events-none w-16 h-16 flex flex-col items-center justify-center -translate-x-1/2 -translate-y-1/2 ${isDark ? 'text-white' : 'text-black'}`}
              style={{ left: mousePos.x, top: mousePos.y }}
            >
              <span className="text-4xl drop-shadow-md">{cursorItem.item.icon}</span>
            </div>
          )}

          {/* INTERACTION MESSAGE */}
          {interactionMsg && !inventoryOpen && !bookshelfOpen && (
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-[99] pointer-events-none">
              <div className={`px-6 py-3 border-2 font-['Xirod'] text-[10px] sm:text-xs tracking-widest uppercase transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)] ${isDark ? 'bg-black text-white border-white' : 'bg-white text-black border-black'}`}>
                {interactionMsg}
              </div>
            </div>
          )}

          {/* HUD FIXO */}
          <div className="absolute top-4 left-4 z-0 flex flex-col gap-2 pointer-events-none">
            <div className={`text-xs font-mono px-2 py-1 rounded ${isDark ? 'text-white bg-black/50' : 'text-black bg-white/50 border border-black/10'}`}>
              ESC: Liberar mouse
            </div>
            <div className={`text-xs font-mono px-2 py-1 rounded ${isDark ? 'text-white bg-black/50' : 'text-black bg-white/50 border border-black/10'}`}>
              TAB: Inventário
            </div>
            
            {activeItem && !bookshelfOpen && !inventoryOpen && (
              <div className={`mt-4 flex items-center gap-4 border-2 p-2 ${isDark ? 'bg-black border-white' : 'bg-white border-black'}`}>
                <span className="text-4xl">{activeItem.icon}</span>
                <div className="flex flex-col">
                  <span className={`text-[10px] font-['Xirod'] ${isDark ? 'text-white' : 'text-black'}`}>EQUIPADO</span>
                  <span className={`text-xs font-mono ${isDark ? 'text-white' : 'text-black'}`}>{activeItem.name}</span>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
