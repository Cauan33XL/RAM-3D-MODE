import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';

const INTERACTABLES = [
  { id: 'bookshelf', pos: new THREE.Vector3(-4.8, 0, -3), msg: 'Aperte "E" para Acessar a Estante' },
  { id: 'pc', pos: new THREE.Vector3(-1.5, 1.2, 4.8), msg: 'Aperte "E" para Usar o PC' },
  { id: 'tv', pos: new THREE.Vector3(0, 2.125, -5), msg: 'Aperte "E" para Expandir a TV' },
  { id: 'videogame', pos: new THREE.Vector3(-0.8, 0.95, -4.7), msg: 'Aperte "E" para Inserir Jogo' },
  { id: 'vhs', pos: new THREE.Vector3(0.8, 0.95, -4.7), msg: 'Aperte "E" para Inserir Fita' },
];

export function Player() {
  const { camera } = useThree();
  const dummyCamera = React.useMemo(() => new THREE.PerspectiveCamera(), []);

  const [moveForward, setMoveForward] = useState(false);
  const [moveBackward, setMoveBackward] = useState(false);
  const [moveLeft, setMoveLeft] = useState(false);
  const [moveRight, setMoveRight] = useState(false);
  
  const activeHandItemIndex = useGameStore(state => state.activeHandItemIndex);
  const hotbar = useGameStore(state => state.hotbar);
  const activeItem = activeHandItemIndex !== null ? hotbar[activeHandItemIndex] : null;
  const [cameraMode, setCameraMode] = useState<1 | 2 | 3>(1);

  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const playerPos = useRef(new THREE.Vector3(0, 1.8, 0)); // Physical position

  // Refs for animation
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const euler = React.useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);

  useEffect(() => {
    // Inicializa a posição física na posição atual da câmera
    playerPos.current.copy(camera.position);
    dummyCamera.quaternion.copy(camera.quaternion);
  }, [camera, dummyCamera]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'Digit1':
          setCameraMode(1);
          break;
        case 'Digit2':
          setCameraMode(2);
          break;
        case 'Digit3':
          setCameraMode(3);
          break;
        case 'ArrowUp':
        case 'KeyW':
          setMoveForward(true);
          break;
        case 'ArrowLeft':
        case 'KeyA':
          setMoveLeft(true);
          break;
        case 'ArrowDown':
        case 'KeyS':
          setMoveBackward(true);
          break;
        case 'ArrowRight':
        case 'KeyD':
          setMoveRight(true);
          break;
        case 'KeyE':
          const isMenuOpen = useGameStore.getState().bookshelfOpen || useGameStore.getState().inventoryOpen;
          if (isMenuOpen) return; // Prevent interaction if menu is open

          const target = useGameStore.getState().interactionTarget;
          if (target === 'bookshelf') {
            document.exitPointerLock();
            useGameStore.getState().toggleBookshelf(true);
          }
          else if (target === 'pc') useGameStore.getState().setActivePcProject('https://pt.wikipedia.org/wiki/Sistema_operativo');
          else if (target === 'tv') {
            if (useGameStore.getState().tvContent) useGameStore.getState().toggleFullscreenTV();
          }
          else if (target === 'videogame') {
            if (useGameStore.getState().tvContent?.type === 'game') useGameStore.getState().ejectTVContent();
            else useGameStore.getState().insertIntoGameConsole();
          }
          else if (target === 'vhs') {
            if (useGameStore.getState().tvContent?.type === 'vhs') useGameStore.getState().ejectTVContent();
            else useGameStore.getState().insertIntoVHS();
          }
          break;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'ArrowUp':
        case 'KeyW':
          setMoveForward(false);
          break;
        case 'ArrowLeft':
        case 'KeyA':
          setMoveLeft(false);
          break;
        case 'ArrowDown':
        case 'KeyS':
          setMoveBackward(false);
          break;
        case 'ArrowRight':
        case 'KeyD':
          setMoveRight(false);
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useFrame((state, delta) => {
    const isMenuOpen = useGameStore.getState().bookshelfOpen || useGameStore.getState().inventoryOpen;

    // 1. FÍSICA E MOVIMENTAÇÃO BÁSICA
    velocity.current.x -= velocity.current.x * 10.0 * delta;
    velocity.current.z -= velocity.current.z * 10.0 * delta;

    if (!isMenuOpen) {
      direction.current.z = Number(moveForward) - Number(moveBackward);
      direction.current.x = Number(moveLeft) - Number(moveRight);
      direction.current.normalize();

      if (moveForward || moveBackward) velocity.current.z -= direction.current.z * 40.0 * delta;
      if (moveLeft || moveRight) velocity.current.x -= direction.current.x * 40.0 * delta;
    } else {
      velocity.current.x = 0;
      velocity.current.z = 0;
    }

    // A dummyCamera recebe o input do mouse via PointerLockControls
    euler.setFromQuaternion(dummyCamera.quaternion);
    const yaw = euler.y;
    // Opcionalmente podemos usar o pitch (euler.x) se quiser

    // Vetores de movimento baseados no yaw da câmera (direção que o mouse aponta)
    const forwardVec = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const rightVec = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

    // velocity.z é negativo quando movemos pra frente, então invertemos o sinal no forward
    playerPos.current.addScaledVector(rightVec, velocity.current.x * delta);
    playerPos.current.addScaledVector(forwardVec, -velocity.current.z * delta);

    // 2. SISTEMA DE INTERAÇÃO (Proximidade)
    let closestId: string | null = null;
    let closestMsg = '';
    let minDistance = 2.0; // Distância máxima para interagir

    const tvContent = useGameStore.getState().tvContent;

    for (const item of INTERACTABLES) {
      // Ignorar Y para facilitar a interação
      const dist = Math.sqrt(
        Math.pow(playerPos.current.x - item.pos.x, 2) + 
        Math.pow(playerPos.current.z - item.pos.z, 2)
      );
      if (dist < minDistance) {
        minDistance = dist;
        closestId = item.id;
        closestMsg = item.msg;
        
        // Mensagens dinâmicas para Ejetar
        if (item.id === 'videogame' && tvContent?.type === 'game') {
          closestMsg = 'Aperte "E" para Ejetar Jogo';
        }
        if (item.id === 'vhs' && tvContent?.type === 'vhs') {
          closestMsg = 'Aperte "E" para Ejetar Fita';
        }
      }
    }

    if (useGameStore.getState().interactionTarget !== closestId) {
      useGameStore.getState().setInteraction(closestId, closestMsg);
    }

    // 3. COLISÕES COM AS PAREDES DO QUARTO
    if (playerPos.current.x < -5.0) playerPos.current.x = -5.0;
    if (playerPos.current.x > 5.0) playerPos.current.x = 5.0;
    if (playerPos.current.z < -5.0) playerPos.current.z = -5.0;
    if (playerPos.current.z > 5.0) playerPos.current.z = 5.0;

    // Efeito de bobbing
    const speed = Math.sqrt(velocity.current.x ** 2 + velocity.current.z ** 2);
    const isMoving = speed > 0.5;
    let targetY = 1.8; 
    if (isMoving) targetY += Math.sin(state.clock.elapsedTime * 12) * 0.06;
    
    playerPos.current.y = THREE.MathUtils.lerp(playerPos.current.y, targetY, 15 * delta);

    // 3. POSICIONAMENTO DO PERSONAGEM (AVATAR)
    if (bodyRef.current) {
      bodyRef.current.position.set(playerPos.current.x, playerPos.current.y - 0.65, playerPos.current.z);
      
      // Personagem sempre olha na direção que está andando (yaw da câmera)
      const targetQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      bodyRef.current.quaternion.slerp(targetQuat, 15 * delta);

      // Em 1ª pessoa, recuamos o corpo levemente para não vermos por dentro dele
      if (cameraMode === 1) {
        const pushBack = new THREE.Vector3(0, 0, 0.25).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        bodyRef.current.position.add(pushBack);
      }

      // 2. ANIMAÇÃO DE CAMINHADA
      const isHoldingItem = useGameStore.getState().activeHandItemIndex !== null;

      if (velocity.current.lengthSq() > 0.1) {
        const time = state.clock.getElapsedTime();
        const speed = 10;
        const angle = Math.sin(time * speed) * 0.5;

        if (leftLegRef.current && rightLegRef.current) {
          leftLegRef.current.rotation.x = angle;
          rightLegRef.current.rotation.x = -angle;
        }
        if (leftArmRef.current && rightArmRef.current) {
          leftArmRef.current.rotation.x = -angle;
          
          if (isHoldingItem) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -Math.PI / 2.2, 0.1);
          } else {
            rightArmRef.current.rotation.x = angle;
          }
        }
      } else {
        // Retornar ao estado de repouso suavemente
        if (leftLegRef.current && rightLegRef.current) {
          leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.1);
          rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.1);
        }
        if (leftArmRef.current && rightArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, 0.1);
          
          if (isHoldingItem) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -Math.PI / 2.2, 0.1);
          } else {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, 0.1);
          }
        }
      }
    }

    // 4. POSICIONAMENTO DA CÂMERA REAL
    const targetCamPos = playerPos.current.clone();

    if (cameraMode === 1) {
      // PRIMEIRA PESSOA
      // Avançamos um tiquinho a câmera para ficar no "olho"
      const forwardOffset = new THREE.Vector3(0, 0, -0.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      targetCamPos.add(forwardOffset);
      
      camera.position.copy(targetCamPos);
      camera.quaternion.copy(dummyCamera.quaternion);

    } else if (cameraMode === 2) {
      // TERCEIRA PESSOA COSTAS
      const offset = new THREE.Vector3(0, 0.5, 3).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      targetCamPos.add(offset);
      
      if (targetCamPos.x < -5.4) targetCamPos.x = -5.4;
      if (targetCamPos.x > 5.4) targetCamPos.x = 5.4;
      if (targetCamPos.z < -5.4) targetCamPos.z = -5.4;
      if (targetCamPos.z > 5.4) targetCamPos.z = 5.4;

      camera.position.copy(targetCamPos);
      camera.quaternion.copy(dummyCamera.quaternion);

    } else if (cameraMode === 3) {
      // TERCEIRA PESSOA FRONTAL
      // Câmera desloca-se 3 metros à FRENTE do personagem (-Z)
      const offset = new THREE.Vector3(0, 0.5, -3).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      targetCamPos.add(offset);

      if (targetCamPos.x < -5.4) targetCamPos.x = -5.4;
      if (targetCamPos.x > 5.4) targetCamPos.x = 5.4;
      if (targetCamPos.z < -5.4) targetCamPos.z = -5.4;
      if (targetCamPos.z > 5.4) targetCamPos.z = 5.4;

      camera.position.copy(targetCamPos);

      // A câmera DEVE olhar PARA o personagem!
      const lookAtTarget = playerPos.current.clone();
      lookAtTarget.y = playerPos.current.y;

      const tempMatrix = new THREE.Matrix4();
      tempMatrix.lookAt(camera.position, lookAtTarget, new THREE.Vector3(0, 1, 0));
      const lookAtQuat = new THREE.Quaternion().setFromRotationMatrix(tempMatrix);
      
      camera.quaternion.copy(lookAtQuat);
    }
  });

  return (
    <>
      <PointerLockControls 
        selector="#game-canvas"
        camera={dummyCamera} 
      />
      {/* Player Model */}
      <group ref={bodyRef}>
        {/* Head */}
        <mesh position={[0, 0.7, 0]} castShadow>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshStandardMaterial color="#ffedd5" />
        </mesh>

        {/* Torso */}
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 1.2, 16]} />
          <meshStandardMaterial color="#4f46e5" />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.35, 0.45, 0]}>
          <mesh position={[0, -0.35, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.7, 16]} />
            <meshStandardMaterial color="#4f46e5" />
          </mesh>
        </group>
        
        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.35, 0.45, 0]}>
          <mesh position={[0, -0.35, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.7, 16]} />
            <meshStandardMaterial color="#4f46e5" />
          </mesh>

          {/* Fita / Cartucho segurado */}
          {activeItem && (
            <mesh position={[0, -0.75, 0.05]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
              {activeItem.type === 'vhs' ? (
                <boxGeometry args={[0.25, 0.05, 0.4]} />
              ) : (
                <boxGeometry args={[0.15, 0.15, 0.05]} />
              )}
              <meshStandardMaterial color={activeItem.type === 'vhs' ? '#111111' : '#444444'} />
              
              {/* Etiqueta na Fita pra ficar mais legal */}
              {activeItem.type === 'vhs' && (
                <mesh position={[0, 0.026, 0]}>
                  <planeGeometry args={[0.2, 0.15]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              )}
            </mesh>
          )}
        </group>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.12, -0.6, 0]}>
          <mesh position={[0, -0.45, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.09, 0.9, 16]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        </group>
        
        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.12, -0.6, 0]}>
          <mesh position={[0, -0.45, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.09, 0.9, 16]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        </group>
      </group>
    </>
  );
}
