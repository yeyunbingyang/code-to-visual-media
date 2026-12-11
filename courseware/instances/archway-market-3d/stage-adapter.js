(() => {
  const sceneUrl = new URL('./scene3d.js', document.currentScript.src);
  const tradeUrl = new URL('./trade.js', document.currentScript.src);

  function createActivity(THREE, root, createTrade, itemNames, stalls) {
    const barter = createTrade();
    const actions = stalls.map(({ name }, index) => ({ id: index, label: name }));
    const signs = [];
    let message = '';

    for (const { id, label } of actions) {
      const counter = root.getObjectByName('市集柜台 ' + (id + 1));
      counter.traverse(mesh => {
        if (mesh.isMesh) mesh.userData.stageAction = id;
      });

      // 标记跟随柜台的三维坐标，始终面向观察者。
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      const pen = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, toneMapped: false }));
      sign.position.fromArray(counter.userData.signPosition);
      sign.scale.set(.92, .92, 1);
      sign.name = label;
      sign.userData.stageAction = id;
      root.add(sign);
      signs.push({ pen, texture });
    }

    function updateSigns() {
      signs.forEach(({ pen, texture }, index) => {
        const ready = index === barter.holding;
        pen.clearRect(0, 0, 64, 64);
        pen.beginPath();
        pen.arc(32, 32, 29, 0, 2 * Math.PI);
        pen.fillStyle = ready ? '#f9dd9a' : '#352820';
        pen.fill();
        pen.lineWidth = 3;
        pen.strokeStyle = ready ? '#4a3422' : '#efcf92';
        pen.stroke();
        pen.fillStyle = ready ? '#39291d' : '#fff1d0';
        pen.font = 'bold 35px sans-serif';
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.fillText(index < barter.holding ? '✓' : String(index + 1), 32, 33);
        texture.needsUpdate = true;
      });
    }

    updateSigns();
    return {
      actions,
      get nextAction() { return barter.holding; },
      get status() {
        const { holding } = barter;
        if (holding === stalls.length) return '已换到琥珀果，市集之旅完成。';
        return (message ? message + ' ' : '') + '手持' + itemNames[holding] + '。点击' + stalls[holding].name + '换取' + itemNames[holding + 1] + '。';
      },
      activate(id) {
        if (barter.holding === stalls.length) return;
        if (barter.exchange(id)) {
          message = '';
          updateSigns();
        } else {
          message = id < barter.holding ? '这个摊位已经交换过。' : '缺少这个摊位需要的物品。';
        }
      },
      reset() {
        barter.reset();
        message = '';
        updateSigns();
      },
    };
  }

  window.COURSEWARE_MODULES.register({
    id: 'archway-market-3d',
    mode: 'native-3d-stage',
    async mount({ THREE, normalize }) {
      const [{ createMarketArtwork }, { createTrade, itemNames, stalls }] = await Promise.all([
        import(sceneUrl.href), import(tradeUrl.href)
      ]);
      const root = new THREE.Group();
      root.name = 'archway-market-3d-stage';
      const { lights } = createMarketArtwork(THREE, 'final', root);
      // 展台使用总览的灯光。灯笼保留发光材质，局部光源留在试玩页。
      lights.forEach(light => light.removeFromParent());
      normalize(root, { padX: 0.94, padZ: 0.96, padY: 0.95 });
      const activity = createActivity(THREE, root, createTrade, itemNames, stalls);
      return { root, activity };
    }
  });
})();
