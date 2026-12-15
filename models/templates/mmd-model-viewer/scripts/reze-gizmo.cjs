// reze-engine 0.78.0 的骨骼点已转换到世界坐标，但旋转环绘制与拾取仍在模型局部空间。
// 只在主编辑器编译期间补足根变换。固定补丁匹配数量，升级依赖时必须重新核对。
module.exports = function transformGizmo(source) {
  const replace = (from, to, count) => {
    if (source.split(from).length - 1 !== count) throw Error('请复核 Reze 适配点 ' + from.slice(0, 80));
    source = source.replaceAll(from, to);
  };
  if (this.resourcePath.endsWith('model.js')) {
    // 清理上一段独有的通道。手动修正在动作混合之后、IK 与物理之前生效。
    replace('this.undoBoneMorphs();', 'this.undoBoneMorphs(); this.studioLayer?.before();', 1);
    const offsets = 'for (const [idx, offset] of this.boneRotationOffsets) {';
    replace(offsets, 'this.studioLayer?.after(); ' + offsets, 1);
    return source;
  }
  // 隐藏舞台时恢复原影棚地面。
  replace(
    'if (inst.isStage)\n                return true;',
    'if (inst.isStage && inst.model.visible)\n                return true;',
    1
  );
  replace(
    'const bonePos = boneMat.getPosition();',
    `
    const localPoint = boneMat.getPosition();
    const rootScale = inst.model.scale;
    const bonePos = inst.model.position.add(Quat.rotateVec(inst.model.rotation,
      new Vec3(localPoint.x * rootScale, localPoint.y * rootScale, localPoint.z * rootScale)));
  `,
    2
  );
  replace(
    '= boneMat.toQuat().normalize();',
    '= inst.model.rotation.multiply(boneMat.toQuat()).normalize();',
    2
  );
  replace(
    'parentWorldRot.clone().conjugate()',
    'inst.model.rotation.multiply(parentWorldRot).conjugate()',
    1
  );
  // 只让被覆写的材质退出自动分组。还原时重新挂回已编译的组，不改其他材质。
  replace(
    'assignDrawCallGroups(inst, claimed) {',
    `
    setStudioMaterials(key, names) {
      const inst = this.modelInstances.get(key);
      const groups = this.currentClaims(inst);
      for (const name of names) groups.delete(name);
      this.assignDrawCallGroups(inst, groups);
      this.bundlesDirty = true;
    }
    assignDrawCallGroups(inst, claimed) {`,
    1
  );
  // 材质表情仍以修改后的底色与高光为基准，表情不会重置预设。
  replace(
    'if (patch.diffuse) {',
    `
    const target = inst.materialMorphByIndex?.get(index);
    if (target) {
      if (patch.diffuse) target.base.set(patch.diffuse, 0);
      if (patch.ambient) target.base.set(patch.ambient, 4);
      if (patch.specularPower !== undefined) target.base[7] = patch.specularPower;
      if (patch.specular) target.base.set(patch.specular, 8);
      this.applyMaterialMorphs(inst);
      return true;
    }
    if (patch.diffuse) {`,
    1
  );
  // 绿幕及透明输出只隐藏天空，保留环境照明。
  replace(
    'const showingWorld = this.backdropEquirectView === null && this.worldEquirectView !== null;',
    'const showingWorld = !this.studioCutout && this.backdropEquirectView === null && this.worldEquirectView !== null;',
    2
  );
  // 引擎公开的 resetPhysics 不清空接触历史。复用原厂初始化，保留重力、地面与付与骨阻尼。
  const start = source.indexOf('const rbs = model.getRigidbodies();');
  const end = source.indexOf('// Its ObjectLight:', start);
  if (start < 0 || end < 0 || !source.slice(start, end).includes('new RezePhysics('))
    throw Error('请复核 Reze 刚体初始化');
  const factory = source.slice(start, end);
  replace(factory, 'const physics = this.createStudioPhysics(model, isStage, isPlane);\n', 1);
  // 暂停时上传表情，避免再次推进骨骼和刚体。沿用引擎原有材质与顶点更新代码。
  const morphStart = source.indexOf('if (inst.materialMorphTargets && inst.model.consumeAuxMorphDirty())');
  const morphEnd = source.indexOf('// Hidden models keep animating', morphStart);
  if (morphStart < 0 || morphEnd < 0) throw Error('请复核 Reze 表情上传');
  const upload = source.slice(morphStart, morphEnd);
  replace(upload, 'this.uploadStudioMorphs(inst, verticesChanged);\n', 1);
  replace(
    'updateInstances(deltaTime) {',
    `
    uploadStudioMorphs(inst, verticesChanged) {
      ${upload}
    }
    refreshStudioMorphs(name) {
      const inst = this.modelInstances.get(name);
      this.uploadStudioMorphs(inst, true);
      if (inst.vertexBufferNeedsUpdate) this.updateVertexBuffer(inst);
    }
    createStudioPhysics(model, isStage, isPlane) {
      ${factory}
      return physics;
    }
    advanceStudioPose(deltaTime, restarts) {
      this.updateInstances(deltaTime, restarts);
    }
    updateInstances(deltaTime, restarts) {`,
    1
  );
  replace(
    'inst.physics.step(deltaTime,',
    `
    const restart = restarts?.has(inst.model);
    if (restart) inst.physics = this.createStudioPhysics(inst.model, inst.isStage, inst.isPlane);
    inst.physics.step(restart ? 0 : deltaTime,`,
    1
  );
  // 开启物理时由编辑器先完成求值。主视口、特写、截图都只画最后一次求值结果。
  replace(
    'this.updateInstances(deltaTime);',
    'if (!this.physicsEnabled) this.updateInstances(deltaTime);',
    1
  );
  return source;
};
