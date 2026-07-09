import React, { useState, useRef } from 'react';
import { Html, Grid, Edges } from '@react-three/drei';
import { Bed, Bookshelf, Plant, Painting, Door, Window, Desk, Chair, PC, SmallShelf, Sofa, TVRack, TVMonitor, VideoGame, VHSPlayer } from './Furniture';
import { useGameStore } from '../store/useGameStore';

export function Room({ isDark = true }: { isDark?: boolean }) {
  const activePcProject = useGameStore(state => state.activePcProject);
  
  const tvContent = useGameStore(state => state.tvContent);
  const tvFullscreen = useGameStore(state => state.tvFullscreen);
  const insertIntoVHS = useGameStore(state => state.insertIntoVHS);
  const insertIntoGameConsole = useGameStore(state => state.insertIntoGameConsole);
  const toggleBookshelf = useGameStore(state => state.toggleBookshelf);
  const toggleFullscreenTV = useGameStore(state => state.toggleFullscreenTV);

  return (
    <group>
      <Grid 
        infiniteGrid 
        fadeDistance={isDark ? 30 : 20}
        fadeStrength={1}
        cellColor={isDark ? "white" : "black"}
        cellThickness={0.5}
        cellSize={0.5}
        sectionColor={isDark ? "white" : "black"} 
        sectionSize={2.5}
        sectionThickness={1}
        position={[0, 0, 0]} 
      />

      {/* Walls */}
      <mesh position={[0, 2.5, -6]}>
        <boxGeometry args={[12, 5, 0.2]} />
        <meshBasicMaterial color={isDark ? "black" : "white"} />
        <Edges color={isDark ? "white" : "black"} />
      </mesh>
      <mesh position={[0, 2.5, 6]}>
        <boxGeometry args={[12, 5, 0.2]} />
        <meshBasicMaterial color={isDark ? "black" : "white"} />
        <Edges color={isDark ? "white" : "black"} />
      </mesh>
      <mesh position={[-6, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[12, 5, 0.2]} />
        <meshBasicMaterial color={isDark ? "black" : "white"} />
        <Edges color={isDark ? "white" : "black"} />
      </mesh>
      <mesh position={[6, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[12, 5, 0.2]} />
        <meshBasicMaterial color={isDark ? "black" : "white"} />
        <Edges color={isDark ? "white" : "black"} />
      </mesh>
      {/* Furniture */}
      <Bed isDark={isDark} position={[3.5, 0, 3]} rotation={[0, Math.PI, 0]} />
      <Bookshelf 
        isDark={isDark}
        position={[-4.8, 0, -3]} 
        rotation={[0, Math.PI / 4, 0]} 
      />
      <Plant isDark={isDark} position={[-4.5, 0, 4.5]} />
      <Plant isDark={isDark} position={[4.5, 0, -4.5]} />
      
      {/* Architectural Elements */}
      <Door isDark={isDark} position={[-5.9, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Window isDark={isDark} position={[5.9, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]} />

      {/* Workspace */}
      <Desk isDark={isDark} position={[-1.5, 0, 4.8]} rotation={[0, Math.PI, 0]} />
      <PC 
        isDark={isDark}
        position={[-1.5, 1.2, 4.8]} 
        rotation={[0, Math.PI, 0]} 
      >
        {activePcProject && (
          <Html
            transform
            distanceFactor={0.68}
            position={[0, 0, 0]}
            rotation={[0, 0, 0]}
            occlude
          >
            <div style={{ width: '800px', height: '510px', position: 'relative', overflow: 'hidden', backgroundColor: '#050505' }} className="overflow-hidden">
              <iframe
                src={activePcProject}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none'
                }}
                title="PC View"
              />
            </div>
          </Html>
        )}
      </PC>
      <Chair isDark={isDark} position={[-1.5, 0, 3.8]} rotation={[0, 0, 0]} />
      <SmallShelf isDark={isDark} position={[0.7, 0, 5.5]} rotation={[0, Math.PI, 0]} />

      {/* Living Area */}
      <Sofa isDark={isDark} position={[0, 0, -1.0]} rotation={[0, Math.PI, 0]} />

      {/* Decorations */}
      <Painting isDark={isDark} position={[-1.5, 3, 5.8]} rotation={[0, Math.PI, 0]} title="Meu Currículo" url="/favicon.png" width={1.5} height={1.5} />
      <Painting isDark={isDark} position={[3.5, 3.5, -5.8]} rotation={[0, 0, 0]} title="Desenvolvedor" />

      {/* TV Desk */}
      <TVRack isDark={isDark} position={[0, 0, -5]} />

      {/* TV Screen */}
      <TVMonitor 
        isDark={isDark}
        position={[0, 2.125, -5]}
      >
        {tvContent && (
          <Html
            transform={!tvFullscreen}
            distanceFactor={!tvFullscreen ? 1.48 : undefined}
            position={tvFullscreen ? [0, 0, 4] : [0, 0, 0]}
            rotation={[0, 0, 0]}
            occlude={!tvFullscreen}
            zIndexRange={tvFullscreen ? [100, 0] : undefined}
          >
            <div 
              style={!tvFullscreen ? { width: '972px', height: '540px', position: 'relative', overflow: 'hidden', backgroundColor: '#111' } : { backgroundColor: '#111' }}
              className={`overflow-hidden transition-all duration-500 ${tvFullscreen ? 'rounded-lg w-[80vw] h-[80vh] shadow-[0_0_100px_rgba(255,255,255,0.2)] fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[99999]' : ''}`}
            >
              <iframe
                src={tvContent.url}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none'
                }}
                title={tvContent.name}
              />
              {tvFullscreen && (
                <button onClick={(e) => { e.stopPropagation(); toggleFullscreenTV(false); }} className="absolute top-4 right-4 bg-black border-2 border-white text-white px-4 py-2 font-['Xirod'] text-xs hover:bg-white hover:text-black transition-colors cursor-pointer">
                  FECHAR
                </button>
              )}
            </div>
          </Html>
        )}
      </TVMonitor>

      {/* Video Game */}
      <VideoGame 
        isDark={isDark}
        position={[-0.8, 0.95, -4.7]} 
      />

      {/* VHS Player */}
      <VHSPlayer 
        isDark={isDark}
        position={[0.8, 0.95, -4.7]} 
      />

    </group>
  );
}
