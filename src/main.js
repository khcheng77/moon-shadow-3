import * as THREE from 'three';
import './style.css';
import { config } from './config.js';
import { Game } from './game/Game.js';

// 進入點：載入圖集後啟動遊戲
const root = document.getElementById('app');
const loading = document.createElement('div');
loading.className = 'loading';
loading.textContent = '載入中…';
document.body.append(loading);

const loader = new THREE.TextureLoader();
const load = (file) =>
  new Promise((ok, fail) =>
    loader.load(
      `${import.meta.env.BASE_URL}assets/${file}`,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        ok(t);
      },
      undefined,
      fail,
    ),
  );

const A = config.atlas;
Promise.all([load(A.hero.file), load(A.fan.file), load(A.press.file), load(A.ally.file)])
  .then(([hero, fan, press, ally]) => {
    loading.remove();
    const game = new Game(root, { hero, fan, press, ally });
    if (import.meta.env.DEV) {
      window.__game = game;
      window.__config = config;
    }
  })
  .catch(() => {
    loading.textContent = '圖片載入失敗，請重新整理頁面';
  });
