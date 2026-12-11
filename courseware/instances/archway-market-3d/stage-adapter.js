(() => {
  const sceneUrl = new URL('./scene3d.js', document.currentScript.src);

  window.COURSEWARE_MODULES.register({
    id: 'archway-market-3d',
    mode: 'native-3d-stage',
    async mount({ THREE, normalize }) {
      const { createMarketArtwork } = await import(sceneUrl.href);
      const root = new THREE.Group();
      root.name = 'archway-market-3d-stage';
      const { lights } = createMarketArtwork(THREE, 'final', root);
      // 展台使用总览的灯光。灯笼保留发光材质，局部光源留在试玩页。
      lights.forEach(light => light.removeFromParent());
      normalize(root, { padX: 0.94, padZ: 0.96, padY: 0.95 });
      return { root };
    }
  });
})();
